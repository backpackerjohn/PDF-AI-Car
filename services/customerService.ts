import { v4 as uuidv4 } from 'uuid';
import { CustomerProfile } from '../types';
import { INITIAL_CUSTOMER_PROFILE } from '../constants';

const CUSTOMERS_STORAGE_KEY = 'customers';

/**
 * A utility for deep merging objects, crucial for progressive profile updates.
 * It intelligently merges new data into an existing profile without overwriting
 * existing valid data with empty, null, or undefined values.
 * @param {T} target The original customer profile object.
 * @param {Partial<T>} source The new data to merge in.
 * @returns {T} The merged customer profile.
 */
export const deepMerge = <T extends object>(target: T, source: Partial<T>): T => {
    const output = { ...target };
    if (target && source) {
        Object.keys(source).forEach(key => {
            const targetValue = target[key as keyof T];
            const sourceValue = source[key as keyof T];
            if (sourceValue && typeof sourceValue === 'object' && !Array.isArray(sourceValue)) {
                output[key as keyof T] = deepMerge(targetValue as object, sourceValue as object) as T[keyof T];
            } else {
                 if(sourceValue !== undefined && sourceValue !== null && sourceValue !== '') {
                    output[key as keyof T] = sourceValue;
                 }
            }
        });
    }
    return output;
};

/**
 * Retrieves all customer profiles from localStorage.
 * @returns {CustomerProfile[]} An array of customer profiles.
 */
export const getCustomersFromStorage = (): CustomerProfile[] => {
    try {
        const storedCustomers = localStorage.getItem(CUSTOMERS_STORAGE_KEY);
        return storedCustomers ? JSON.parse(storedCustomers) : [];
    } catch (error) {
        console.error("Failed to parse customers from localStorage", error);
        return [];
    }
};

/**
 * Saves an array of customer profiles to localStorage.
 * @param {CustomerProfile[]} customers The array of customers to save.
 */
export const saveCustomersToStorage = (customers: CustomerProfile[]): void => {
    localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(customers));
};

/**
 * Creates a new customer with a unique ID and initial profile data, and saves it.
 * @returns {CustomerProfile} The newly created customer profile.
 */
export const createNewCustomer = (): CustomerProfile => {
    const newCustomer: CustomerProfile = {
        id: uuidv4(),
        ...INITIAL_CUSTOMER_PROFILE
    };
    
    const customers = getCustomersFromStorage();
    const updatedCustomers = [...customers, newCustomer];
    saveCustomersToStorage(updatedCustomers);
    
    return newCustomer;
};

/**
 * Updates a specific customer's profile in storage using a deep merge.
 * @param {string} customerId The ID of the customer to update.
 * @param {Partial<CustomerProfile>} data The partial data to merge into the customer's profile.
 * @returns {CustomerProfile | null} The updated customer profile, or null if not found.
 */
export const updateCustomerInStorage = (customerId: string, data: Partial<CustomerProfile>): CustomerProfile | null => {
    const customers = getCustomersFromStorage();
    let updatedCustomer: CustomerProfile | null = null;

    const updatedCustomers = customers.map(c => {
        if (c.id === customerId) {
            updatedCustomer = deepMerge(c, data);
            return updatedCustomer;
        }
        return c;
    });

    if (updatedCustomer) {
        saveCustomersToStorage(updatedCustomers);
    }

    return updatedCustomer;
};

/**
 * Searches for customers by name, phone, or email.
 * @param {string} query The search query.
 * @returns {CustomerProfile[]} An array of customers matching the query.
 */
export const searchCustomers = (query: string): CustomerProfile[] => {
    const customers = getCustomersFromStorage();
    if (!query) {
        return customers;
    }
    const lowercasedQuery = query.toLowerCase();
    return customers.filter(c => 
        c.personal_info.full_name.toLowerCase().includes(lowercasedQuery) ||
        c.personal_info.phone.includes(lowercasedQuery) ||
        c.personal_info.email.toLowerCase().includes(lowercasedQuery)
    );
};
