import { TemplateStatus, FieldMapping, Form } from '../types';
import { ALL_FORMS } from '../constants';

const TEMPLATE_STATUS_KEY = 'pdf_template_statuses';
const FIELD_MAPPINGS_KEY = 'pdf_field_mappings';

// MOCK DATA: This simulates the fields that would be discovered by a backend
// PDF parsing library after a template is uploaded.
const MOCK_DISCOVERED_FIELDS: { [formId: string]: string[] } = {
    interview_sheet: ['FullName', 'PhoneNumber', 'EmailAddress', 'FullAddress', 'Date'],
    test_drive_agreement: ['CustomerName', 'LicenseNumber', 'LicenseExpDate', 'VehicleMake', 'VehicleModel', 'VehicleVIN', 'Salesperson', 'Date'],
    credit_application: ['ApplicantName', 'ApplicantAddress', 'Employer', 'Position', 'AnnualIncome', 'SSN'],
    reference_sheet: ['CustomerFullName', 'Reference1_Name', 'Reference1_Phone', 'Reference1_Relationship', 'Date'],
    delivery_report: ['CustomerName', 'VehicleYearMakeModel', 'VIN', 'StockNumber', 'Salesperson', 'DeliveryDate'],
    privacy_policy: ['CustomerSignatureName', 'Date'],
    deal_check_list: ['Customer', 'VehicleInfo', 'TradeInfo', 'SalePrice', 'DownPayment'],
    oil_changes_form: ['CustomerAcknowledgementName', 'VehicleModel', 'DateSigned'],
    payoff_authorization: ['CustomerName', 'TradeInVIN', 'LienHolderName', 'PayoffAmount', 'AccountNumber', 'Date'],
};

/**
 * Retrieves template statuses from localStorage, initializing if not present.
 * @returns {TemplateStatus[]} The array of template statuses.
 */
const getStatuses = (): TemplateStatus[] => {
    try {
        const stored = localStorage.getItem(TEMPLATE_STATUS_KEY);
        if (stored) return JSON.parse(stored);
    } catch (e) { console.error("Failed to parse template statuses", e); }
    // Initialize if not present
    const initialStatuses = ALL_FORMS.map(form => ({ formId: form.id, uploaded: false, fileName: null }));
    localStorage.setItem(TEMPLATE_STATUS_KEY, JSON.stringify(initialStatuses));
    return initialStatuses;
};

/**
 * Saves template statuses to localStorage.
 * @param {TemplateStatus[]} statuses The statuses to save.
 */
const saveStatuses = (statuses: TemplateStatus[]) => {
    localStorage.setItem(TEMPLATE_STATUS_KEY, JSON.stringify(statuses));
};

/**
 * Retrieves all field mappings from localStorage.
 * @returns {{ [formId: string]: FieldMapping }} An object where keys are form IDs and values are their mappings.
 */
const getAllMappings = (): { [formId: string]: FieldMapping } => {
    try {
        const stored = localStorage.getItem(FIELD_MAPPINGS_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (e) {
        console.error("Failed to parse field mappings", e);
        return {};
    }
};

/**
 * Saves all field mappings to localStorage.
 * @param {{ [formId: string]: FieldMapping }} mappings The mappings object to save.
 */
const saveAllMappings = (mappings: { [formId: string]: FieldMapping }) => {
    localStorage.setItem(FIELD_MAPPINGS_KEY, JSON.stringify(mappings));
};

// --- EXPORTED SERVICE FUNCTIONS ---

/**
 * Gets the upload status for all templates.
 * @returns {TemplateStatus[]} An array of status objects for each form template.
 */
export const getTemplateStatuses = (): TemplateStatus[] => {
    return getStatuses();
};

/**
 * Marks a template as uploaded and saves its file name.
 * @param {string} formId The ID of the form template.
 * @param {string} fileName The name of the uploaded file.
 * @returns {TemplateStatus[]} The updated array of all template statuses.
 */
export const setTemplateUploaded = (formId: string, fileName: string): TemplateStatus[] => {
    const statuses = getStatuses();
    const updatedStatuses = statuses.map(s => s.formId === formId ? { ...s, uploaded: true, fileName } : s);
    saveStatuses(updatedStatuses);
    return updatedStatuses;
};

/**
 * Gets the mock discovered fields for a given form template.
 * In a real application, this would involve a backend call to a PDF parsing service.
 * @param {string} formId The ID of the form.
 * @returns {string[]} An array of PDF field names discovered in the template.
 */
export const getDiscoveredFields = (formId: string): string[] => {
    return MOCK_DISCOVERED_FIELDS[formId] || [];
};

/**
 * Gets the saved field mappings for a specific form.
 * @param {string} formId The ID of the form.
 * @returns {FieldMapping} The mapping object for the form.
 */
export const getMappingsForForm = (formId: string): FieldMapping => {
    const allMappings = getAllMappings();
    return allMappings[formId] || {};
};

/**
 * Saves the field mappings for a specific form.
 * @param {string} formId The ID of the form.
 * @param {FieldMapping} mappings The mapping object to save for the form.
 */
export const saveMappingsForForm = (formId: string, mappings: FieldMapping) => {
    const allMappings = getAllMappings();
    allMappings[formId] = mappings;
    saveAllMappings(allMappings);
};
