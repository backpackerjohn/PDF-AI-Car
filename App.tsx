import React, { useState, useEffect, useCallback } from 'react';
import { CustomerProfile, Message } from './types';
import CustomerList from './components/CustomerList';
import ChatInterface from './components/ChatInterface';
import CustomerProfilePanel from './components/CustomerProfilePanel';
import FormsPanel from './components/FormsPanel';
import Header from './components/Header';
import AdminPanel from './components/AdminPanel';
import PDFPreviewModal from './components/PDFPreviewModal';
import ErrorNotification from './components/ErrorNotification';
import { extractDataFromText, extractDataFromImage } from './services/geminiService';
import * as customerService from './services/customerService';
import * as messageService from './services/messageService';
import { getRequiredForms } from './services/formService';

/**
 * The main application component.
 * Manages the overall state and orchestrates the different parts of the application.
 */
function App() {
    const [isLoading, setIsLoading] = useState(true);
    const [customers, setCustomers] = useState<CustomerProfile[]>([]);
    const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [isAiThinking, setIsAiThinking] = useState(false);
    const [isAdminViewVisible, setIsAdminViewVisible] = useState(false);
    const [isPreviewModalVisible, setIsPreviewModalVisible] = useState(false);
    const [isCustomerListVisible, setIsCustomerListVisible] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Load initial data from storage on component mount
    useEffect(() => {
        const storedCustomers = customerService.getCustomersFromStorage();
        setCustomers(storedCustomers);
        if (storedCustomers.length > 0 && !selectedCustomerId) {
            setSelectedCustomerId(storedCustomers[0].id);
        }
        setIsLoading(false);
    }, []);

    // Load messages when the selected customer changes
     useEffect(() => {
        if (selectedCustomerId) {
            setMessages(messageService.getMessagesFromStorage(selectedCustomerId));
        } else {
            setMessages([]);
        }
    }, [selectedCustomerId]);

    /**
     * Handles selecting a customer from the list.
     * @param id The ID of the customer to select.
     */
    const handleSelectCustomer = (id: string | null) => {
        setSelectedCustomerId(id);
        setIsAdminViewVisible(false); // Switch back to customer view
        setIsCustomerListVisible(false); // Close mobile sidebar
    };

    /**
     * Handles the creation of a new customer profile.
     */
    const handleCreateCustomer = () => {
        const newCustomer = customerService.createNewCustomer();
        setCustomers(prev => [...prev, newCustomer]);
        setSelectedCustomerId(newCustomer.id);
        setMessages([]);
        setIsAdminViewVisible(false);
        setIsCustomerListVisible(false); // Close mobile sidebar
    };
    
    /**
     * Callback to update a customer's profile data both in state and in persistent storage.
     * @param customerId The ID of the customer to update.
     * @param data A partial CustomerProfile object with the fields to update.
     */
    const updateCustomerProfile = useCallback((customerId: string, data: Partial<CustomerProfile>) => {
        const updatedCustomer = customerService.updateCustomerInStorage(customerId, data);
        if (updatedCustomer) {
            setCustomers(prevCustomers => 
                prevCustomers.map(c => c.id === customerId ? updatedCustomer : c)
            );
        }
    }, []);
    
    /**
     * Handles sending a text message to the AI for data extraction.
     * @param text The user's message text.
     */
    const handleSendMessage = useCallback(async (text: string) => {
        if (!selectedCustomerId) return;
        
        setError(null);
        const newMessage: Message = { role: 'user', text, timestamp: new Date().toISOString() };
        const currentMessages = [...messages, newMessage];
        setMessages(currentMessages);
        messageService.saveMessagesToStorage(selectedCustomerId, currentMessages);


        setIsAiThinking(true);
        try {
            const currentCustomer = customers.find(c => c.id === selectedCustomerId);
            if(currentCustomer) {
                const extractedData = await extractDataFromText(text, currentCustomer);
                if (Object.keys(extractedData).length > 0) {
                   updateCustomerProfile(selectedCustomerId, extractedData);
                   const systemMessage: Message = { role: 'assistant', text: "Profile updated.", timestamp: new Date().toISOString() };
                   setMessages(prev => [...prev, systemMessage]);
                   messageService.saveMessagesToStorage(selectedCustomerId, [...currentMessages, systemMessage]);

                } else {
                    const systemMessage: Message = { role: 'assistant', text: "Noted. Is there anything else?", timestamp: new Date().toISOString() };
                    setMessages(prev => [...prev, systemMessage]);
                    messageService.saveMessagesToStorage(selectedCustomerId, [...currentMessages, systemMessage]);
                }
            }
        } catch (error) {
            console.error(error);
            setError("The AI failed to process the message. Please try rephrasing or check your connection.");
            const errorMessage: Message = { role: 'assistant', text: "Sorry, I couldn't process that. Please try again.", timestamp: new Date().toISOString() };
            setMessages(prev => [...prev, errorMessage]);
            messageService.saveMessagesToStorage(selectedCustomerId, [...currentMessages, errorMessage]);
        } finally {
            setIsAiThinking(false);
        }
    }, [selectedCustomerId, customers, updateCustomerProfile, messages]);

    /**
     * Handles uploading a driver's license image to the AI for OCR.
     * @param file The image file to process.
     */
    const handleImageUpload = useCallback(async (file: File) => {
        if (!selectedCustomerId) return;
        
        setError(null);
        setIsAiThinking(true);
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
             const uploadMessage: Message = { role: 'user', text: `Uploaded driver's license: ${file.name}`, timestamp: new Date().toISOString() };
             let currentMessages = [...messages, uploadMessage];
             setMessages(currentMessages);

            try {
                const base64String = (reader.result as string).split(',')[1];
                const extractedData = await extractDataFromImage(base64String, file.type);

                if(extractedData.number && extractedData.expiration) {
                    const expirationDate = new Date(extractedData.expiration);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0); // Reset time to compare dates only
                    const is_expired = expirationDate < today;
                    
                    const licenseUpdate = {
                        number: extractedData.number,
                        expiration: extractedData.expiration,
                        state: 'OH',
                        is_expired
                    };

                    updateCustomerProfile(selectedCustomerId, { personal_info: { drivers_license: licenseUpdate } as any });
                    
                    let assistantText = `Driver's license scanned and profile updated. License #: ${licenseUpdate.number}, Expires: ${licenseUpdate.expiration}.`;
                    if (is_expired) {
                        assistantText = `⚠️ LICENSE EXPIRED: Scanned license expired on ${licenseUpdate.expiration}. Profile has been updated with a warning.`;
                    }
                    const successMessage: Message = { role: 'assistant', text: assistantText, timestamp: new Date().toISOString() };
                    currentMessages = [...currentMessages, successMessage];
                    setMessages(currentMessages);
                    messageService.saveMessagesToStorage(selectedCustomerId, currentMessages);

                } else {
                     setError("The AI could not extract data from the license image. Please try a clearer picture.");
                     const noDataMessage: Message = { role: 'assistant', text: "I couldn't extract the license number or expiration date from that image. Please try another photo or enter it manually.", timestamp: new Date().toISOString() };
                    currentMessages = [...currentMessages, noDataMessage];
                    setMessages(currentMessages);
                    messageService.saveMessagesToStorage(selectedCustomerId, currentMessages);
                }
            } catch (error) {
                 setError("A system error occurred while processing the image. Please try again later.");
                 const errorMessage: Message = { role: 'assistant', text: "There was an error processing the image.", timestamp: new Date().toISOString() };
                 currentMessages = [...currentMessages, errorMessage];
                 setMessages(currentMessages);
                 messageService.saveMessagesToStorage(selectedCustomerId, currentMessages);
            } finally {
                setIsAiThinking(false);
            }
        };
        reader.onerror = () => {
            setIsAiThinking(false);
            setError("Could not read the uploaded file. It may be corrupted.");
            const errorMessage: Message = { role: 'assistant', text: "Could not read the uploaded file.", timestamp: new Date().toISOString() };
            setMessages(prev => [...prev, errorMessage]);
        };

    }, [selectedCustomerId, updateCustomerProfile, messages]);
    
    const selectedCustomer = customers.find(c => c.id === selectedCustomerId) || null;
    const formsForPreview = selectedCustomer ? getRequiredForms(selectedCustomer).map(f => f.form) : [];

    if (isLoading) {
        return (
             <div className="flex items-center justify-center h-screen bg-gray-100">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-lg text-gray-600">Loading Application...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col h-screen font-sans bg-gray-100 text-gray-900">
            <Header 
                onAdminClick={() => setIsAdminViewVisible(prev => !prev)} 
                onToggleCustomers={() => setIsCustomerListVisible(prev => !prev)}
            />
            <ErrorNotification message={error} onClose={() => setError(null)} />
            <div className="flex flex-1 overflow-hidden">
                <CustomerList
                    customers={customers}
                    selectedCustomerId={selectedCustomerId}
                    onSelectCustomer={handleSelectCustomer}
                    onCreateCustomer={handleCreateCustomer}
                    isVisible={isCustomerListVisible}
                    onClose={() => setIsCustomerListVisible(false)}
                />
                <main className="flex-1 flex flex-col bg-white">
                    {isAdminViewVisible ? (
                        <AdminPanel />
                    ) : selectedCustomer ? (
                        <>
                            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 p-4 overflow-hidden">
                                <div className="md:col-span-2 xl:col-span-3 flex flex-col h-full">
                                    <ChatInterface 
                                        messages={messages}
                                        onSendMessage={handleSendMessage}
                                        onImageUpload={handleImageUpload}
                                        isAiThinking={isAiThinking}
                                    />
                                </div>
                                <div className="md:col-span-1 xl:col-span-2 flex flex-col gap-4 overflow-y-auto pb-4 pr-2">
                                    <CustomerProfilePanel 
                                        customer={selectedCustomer}
                                        onUpdate={(data) => updateCustomerProfile(selectedCustomerId!, data)}
                                    />
                                    <FormsPanel 
                                        customer={selectedCustomer} 
                                        onGenerateClick={() => setIsPreviewModalVisible(true)}
                                    />
                                </div>
                            </div>
                            {isPreviewModalVisible && (
                                <PDFPreviewModal 
                                    forms={formsForPreview}
                                    customer={selectedCustomer}
                                    onClose={() => setIsPreviewModalVisible(false)}
                                />
                            )}
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-gray-500 bg-gray-50">
                            <div className="text-center p-8">
                                <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <h3 className="mt-4 text-lg font-medium text-gray-900">Welcome!</h3>
                                <p className="mt-2 text-sm text-gray-500">Please select a customer from the list or create a new one to start a conversation.</p>
                                <div className="mt-6">
                                    <button
                                        type="button"
                                        onClick={handleCreateCustomer}
                                        className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    >
                                        + Create New Customer
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}

export default App;
