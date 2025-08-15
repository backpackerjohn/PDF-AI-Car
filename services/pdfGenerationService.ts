import { CustomerProfile, FieldMapping } from '../types';
import { getMappingsForForm, getDiscoveredFields } from './templateService';
import { getValueByPath } from '../utils';
import { SALESPERSON_NAME } from '../constants';

/**
 * Represents a single field and its auto-filled value for the PDF preview.
 */
export interface FilledField {
    pdfField: string;
    value: string;
    sourcePath: string;
}

// Special computed values that can be mapped in the UI.
const SPECIAL_HANDLERS: { [key: string]: (customer: CustomerProfile) => string } = {
    '__CURRENT_DATE__': () => new Date().toLocaleDateString('en-US'),
    '__SALESPERSON__': () => SALESPERSON_NAME,
    '__INTEREST_VEHICLE_YMM__': (c) => `${c.vehicle_info.interest_vehicle.year} ${c.vehicle_info.interest_vehicle.make} ${c.vehicle_info.interest_vehicle.model}`.trim(),
    '__TRADE_VEHICLE_YMM__': (c) => `${c.vehicle_info.trade_vehicle.year} ${c.vehicle_info.trade_vehicle.make} ${c.vehicle_info.trade_vehicle.model}`.trim(),
};

/**
 * A list of special, computed keys that can be selected in the field mapping UI.
 */
export const MAPPABLE_SPECIAL_KEYS = Object.keys(SPECIAL_HANDLERS);

// Fields that should be intentionally left blank for manual entry by the salesperson.
const FINANCIAL_FIELDS_TO_SKIP = ['SalePrice', 'DownPayment', 'PayoffAmount', 'AnnualIncome', 'SSN'];

/**
 * Generates the data that would be used to fill a PDF form, based on configured mappings.
 * This function powers the PDF preview modal.
 * @param {string} formId The ID of the form template.
 * @param {CustomerProfile} customer The customer's data profile.
 * @returns {FilledField[]} An array of objects representing the fields to be filled.
 */
export const generatePreviewData = (formId: string, customer: CustomerProfile): FilledField[] => {
    const mappings = getMappingsForForm(formId);
    const discoveredFields = getDiscoveredFields(formId);
    const filledData: FilledField[] = [];

    for (const pdfField of discoveredFields) {
        // Skip certain financial fields to allow manual entry
        if (FINANCIAL_FIELDS_TO_SKIP.includes(pdfField)) {
            filledData.push({ pdfField, value: '[Manual Entry]', sourcePath: 'N/A' });
            continue;
        }

        const mappedPath = mappings[pdfField];
        let value: any = '';

        if (mappedPath) {
            // Check if it's a special computed value
            if (SPECIAL_HANDLERS[mappedPath]) {
                value = SPECIAL_HANDLERS[mappedPath](customer);
            } else {
                // Otherwise, get the value from the customer profile
                value = getValueByPath(customer, mappedPath);
            }
        }
        
        // Format the value for display
        if (value === undefined || value === null || value === '') {
            value = '---';
        } else if (typeof value === 'boolean') {
            value = value ? 'Yes' : 'No';
        } else if (typeof value === 'number' && value === 0) {
            value = '---';
        }

        filledData.push({
            pdfField,
            value: String(value),
            sourcePath: mappedPath || 'Not Mapped',
        });
    }

    return filledData;
};
