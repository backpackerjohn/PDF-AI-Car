import { Message } from '../types';

/**
 * Generates the localStorage key for a customer's messages.
 * @param {string} customerId The ID of the customer.
 * @returns {string} The storage key.
 */
const getStorageKey = (customerId: string) => `messages_${customerId}`;

/**
 * Retrieves all messages for a specific customer from localStorage.
 * @param {string} customerId The ID of the customer.
 * @returns {Message[]} An array of messages.
 */
export const getMessagesFromStorage = (customerId: string): Message[] => {
    if (!customerId) return [];
    try {
        const storedMessages = localStorage.getItem(getStorageKey(customerId));
        return storedMessages ? JSON.parse(storedMessages) : [];
    } catch (error) {
        console.error(`Failed to parse messages for customer ${customerId}`, error);
        return [];
    }
};

/**
 * Saves an array of messages for a specific customer to localStorage.
 * @param {string} customerId The ID of the customer.
 * @param {Message[]} messages The array of messages to save.
 */
export const saveMessagesToStorage = (customerId: string, messages: Message[]): void => {
    if (!customerId) return;
    localStorage.setItem(getStorageKey(customerId), JSON.stringify(messages));
};
