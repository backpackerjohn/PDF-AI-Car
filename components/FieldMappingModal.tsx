import React, { useState, useEffect, useMemo } from 'react';
import { Form, FieldMapping } from '../types';
import * as templateService from '../services/templateService';
import { getCustomerProfileFlatKeys } from '../utils';
import { MAPPABLE_SPECIAL_KEYS } from '../services/pdfGenerationService';

interface FieldMappingModalProps {
    form: Form;
    onClose: () => void;
    onSave: () => void;
}

const FieldMappingModal: React.FC<FieldMappingModalProps> = ({ form, onClose, onSave }) => {
    const [discoveredFields, setDiscoveredFields] = useState<string[]>([]);
    const [mappings, setMappings] = useState<FieldMapping>({});

    const mappableDataKeys = useMemo(() => {
        const profileKeys = getCustomerProfileFlatKeys();
        const specialKeys = MAPPABLE_SPECIAL_KEYS.map(k => ({ key: k, group: 'Special Values' }));
        const personalKeys = profileKeys.filter(k => k.startsWith('personal_info')).map(k => ({ key: k, group: 'Personal Info' }));
        const vehicleKeys = profileKeys.filter(k => k.startsWith('vehicle_info')).map(k => ({ key: k, group: 'Vehicle Info' }));
        const financialKeys = profileKeys.filter(k => k.startsWith('financial_info')).map(k => ({ key: k, group: 'Financial Info' }));
        
        return [
            { group: 'Special Values', keys: specialKeys.map(k => k.key) },
            { group: 'Personal Info', keys: personalKeys.map(k => k.key) },
            { group: 'Vehicle Info', keys: vehicleKeys.map(k => k.key) },
            { group: 'Financial Info', keys: financialKeys.map(k => k.key) },
        ];
    }, []);

    useEffect(() => {
        setDiscoveredFields(templateService.getDiscoveredFields(form.id));
        setMappings(templateService.getMappingsForForm(form.id));
    }, [form.id]);

    const handleMappingChange = (pdfField: string, customerDataPath: string) => {
        setMappings(prev => ({ ...prev, [pdfField]: customerDataPath }));
    };

    const handleSaveChanges = () => {
        templateService.saveMappingsForForm(form.id, mappings);
        onSave();
    };

    return (
        <div 
            className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mapping-modal-title"
        >
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-3xl h-[90vh] flex flex-col">
                <header className="p-4 border-b border-gray-200">
                    <h2 id="mapping-modal-title" className="text-xl font-bold text-gray-800">Field Mapping for "{form.name}"</h2>
                    <p className="text-sm text-gray-500">Match the PDF fields on the left with the corresponding customer data fields on the right.</p>
                </header>
                
                <div className="flex-1 p-6 overflow-y-auto">
                    <div className="space-y-4">
                        {discoveredFields.map(field => (
                            <div key={field} className="grid grid-cols-2 gap-4 items-center">
                                <div className="text-right">
                                    <label htmlFor={`mapping-${field}`} className="text-sm font-medium text-gray-700">{field}</label>
                                </div>
                                <div>
                                    <select
                                        id={`mapping-${field}`}
                                        value={mappings[field] || ''}
                                        onChange={(e) => handleMappingChange(field, e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                                    >
                                        <option value="">-- Not Mapped --</option>
                                        {mappableDataKeys.map(group => (
                                            <optgroup label={group.group} key={group.group}>
                                                {group.keys.map(key => (
                                                    <option key={key} value={key}>{key}</option>
                                                ))}
                                            </optgroup>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <footer className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end space-x-3">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
                        Cancel
                    </button>
                    <button onClick={handleSaveChanges} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
                        Save Mappings
                    </button>
                </footer>
            </div>
        </div>
    );
};

export default FieldMappingModal;
