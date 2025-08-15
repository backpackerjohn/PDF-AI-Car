import React, { useState, useEffect } from 'react';
import { Form, TemplateStatus } from '../types';
import { ALL_FORMS } from '../constants';
import * as templateService from '../services/templateService';
import FieldMappingModal from './FieldMappingModal';

const AdminPanel: React.FC = () => {
    const [statuses, setStatuses] = useState<TemplateStatus[]>([]);
    const [selectedForm, setSelectedForm] = useState<Form | null>(null);

    useEffect(() => {
        setStatuses(templateService.getTemplateStatuses());
    }, []);

    const handleFileUpload = (formId: string, event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            // In a real app, this would upload to a server.
            // Here, we just simulate success and update the status.
            const updatedStatuses = templateService.setTemplateUploaded(formId, file.name);
            setStatuses(updatedStatuses);
        }
    };

    const handleSaveMappings = () => {
        // Mappings are saved within the modal, this just closes it
        setSelectedForm(null); 
    };

    return (
        <div className="p-6 bg-gray-50 h-full overflow-y-auto">
            <h2 className="text-2xl font-bold text-gray-800 mb-1">PDF Template Management</h2>
            <p className="text-sm text-gray-500 mb-6">Upload the 9 dealership PDF templates and map their fields to customer data. This is a one-time setup.</p>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                <ul className="divide-y divide-gray-200">
                    {ALL_FORMS.map(form => {
                        const status = statuses.find(s => s.formId === form.id);
                        return (
                            <li key={form.id} className="py-4 flex items-center justify-between">
                                <div>
                                    <p className="text-md font-medium text-gray-900">{form.name}</p>
                                    <p className="text-sm text-gray-500">
                                        {status?.uploaded ? `File: ${status.fileName}` : 'Template not yet uploaded.'}
                                    </p>
                                </div>
                                <div className="flex items-center space-x-3">
                                    {status?.uploaded && (
                                        <button 
                                            onClick={() => setSelectedForm(form)}
                                            className="px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700">
                                            Map Fields
                                        </button>
                                    )}
                                    <label className="cursor-pointer px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
                                        {status?.uploaded ? 'Replace' : 'Upload'}
                                        <input type="file" className="hidden" accept=".pdf" onChange={(e) => handleFileUpload(form.id, e)} />
                                    </label>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </div>
             {selectedForm && (
                <FieldMappingModal
                    form={selectedForm}
                    onClose={() => setSelectedForm(null)}
                    onSave={handleSaveMappings}
                />
            )}
        </div>
    );
};

export default AdminPanel;
