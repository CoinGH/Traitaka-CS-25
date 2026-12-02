function runCopyExperiment() {
    const originalOrder = {
        id: 'ORD-100',
        createdAt: new Date(),
        customer: { name: 'Олена', address: { city: 'Київ' } },
        extraNote: undefined
    };
    const shallowCopy = { ...originalOrder };
    shallowCopy.customer.address.city = 'Львів';
    console.log('Оригінал після Spread:', originalOrder.customer.address.city);
    const assignedCopy = Object.assign({}, originalOrder);
    assignedCopy.customer.address.city = 'Харків';
    console.log('Оригінал після Object.assign:', originalOrder.customer.address.city);
    originalOrder.customer.address.city = 'Київ';
    const jsonCopy = JSON.parse(JSON.stringify(originalOrder));
    console.log('JSON createdAt instanceof Date:', jsonCopy.createdAt instanceof Date);
    console.log('JSON has extraNote:', Object.hasOwn(jsonCopy, 'extraNote'));
    const deepCopy = structuredClone(originalOrder);
    deepCopy.customer.address.city = 'Одеса';
    console.log('Оригінал після structuredClone:', originalOrder.customer.address.city);
    console.log('structuredClone createdAt instanceof Date:', deepCopy.createdAt instanceof Date);
    console.log('structuredClone has extraNote:', Object.hasOwn(deepCopy, 'extraNote'));
}

function toSnakeCase(str) {
    return str.replace(/[A-Z]/g, letter => '_' + letter.toLowerCase());
}

function convertKeysToSnakeCase(data) {
    if (Array.isArray(data)) return data.map(convertKeysToSnakeCase);
    if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
        return Object.fromEntries(Object.entries(data).map(([key, value]) =>
            [toSnakeCase(key), convertKeysToSnakeCase(value)]));
    }
    return data;
}

function deepFreeze(targetObject) {
    if (targetObject === null || typeof targetObject !== 'object') return targetObject;
    for (const key of Object.getOwnPropertyNames(targetObject)) {
        deepFreeze(targetObject[key]);
    }
    return Object.freeze(targetObject);
}

function toCamelCase(str) {
    return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

function convertKeysToCamelCase(data) {
    if (Array.isArray(data)) return data.map(convertKeysToCamelCase);
    if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
        return Object.fromEntries(Object.entries(data).map(([key, value]) =>
            [toCamelCase(key), convertKeysToCamelCase(value)]));
    }
    return data;
}

function diffObjects(prevObj, nextObj) {
    return Object.fromEntries(Object.entries(nextObj).filter(([key, value]) =>
        !Object.hasOwn(prevObj, key) || !Object.is(prevObj[key], value)));
}

class OrderProcessingService {
    constructor({ apiEndpoint = 'https://api.techshop.ua/v1/orders',
        allowedPaymentMethods = ['card_online', 'cash_on_delivery', 'apple_pay'],
        currency = 'USD' } = {}) {
        this.apiEndpoint = apiEndpoint;
        this.currency = currency;
        this.allowedPaymentMethods = Object.freeze([...allowedPaymentMethods]);
    }

    sanitizeProductForCart(product) {
        const { description, rating, ...cartSnapshot } = product;
        const { id, image, title, price } = cartSnapshot;
        return { productId: id, productImage: image, productTitle: title, productPrice: price, quantity: 1 };
    }

    buildOrderDTO(rawFormData, rawCartItems) {
        const safeCart = structuredClone(rawCartItems);
        if (!Array.isArray(safeCart) || !safeCart.length) {
            throw new Error('Неможливо оформити порожнє замовлення!');
        }
        const {
            clientName: rawName = '', clientPhone: rawPhone = '', clientEmail: rawEmail = '',
            delivery_city: rawCity = '', delivery_branch: rawBranch = '',
            payment_type: rawPayment = 'card_online', order_comment: rawComment = '', orderPromo: rawPromo = ''
        } = rawFormData || {};
        const customer = {
            fullName: rawName.trim().replace(/\s+/g, ' '),
            phone: rawPhone.replace(/[\s()\-]/g, ''),
            email: rawEmail.trim().toLowerCase()
        };
        if (!customer.fullName || !/^\+?380\d{9}$/.test(customer.phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
            throw new Error('Перевірте дані покупця!');
        }
        if (!rawCity.trim()) throw new Error('Вкажіть місто доставки!');
        const branchId = rawBranch.trim() ? Number(rawBranch) : null;
        if (branchId !== null && (!Number.isInteger(branchId) || branchId <= 0)) {
            throw new Error('Некоректний номер відділення!');
        }
        const paymentMethod = this.allowedPaymentMethods.includes(rawPayment) ? rawPayment : 'card_online';
        const items = safeCart.map(({ productId, quantity = 1, productPrice }) => {
            const parsedQty = Number.parseInt(quantity, 10);
            const parsedPrice = Number.parseFloat(productPrice);
            if (!Number.isInteger(parsedQty) || parsedQty <= 0 || parsedQty !== Number(quantity)) {
                throw new Error(`Некоректна кількість товару з ID ${productId}`);
            }
            if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice !== Number(productPrice)) {
                throw new Error(`Некоректна ціна товару з ID ${productId}`);
            }
            return { productId, quantity: parsedQty, clientUnitCost: Number(parsedPrice.toFixed(2)) };
        });
        const clientOrderObject = {
            customer,
            delivery: { city: rawCity.trim(), branchId },
            paymentMethod,
            comment: rawComment.trim() || null,
            promoCode: rawPromo.trim().toUpperCase() || null,
            items,
            currency: this.currency,
            clientTimestamp: new Date().toISOString()
        };
        const sanitizedOrder = Object.fromEntries(Object.entries(clientOrderObject)
            .filter(([, value]) => value !== null));
        return deepFreeze(convertKeysToSnakeCase(sanitizedOrder));
    }

    prepareRequestPayload(orderDTO) {
        return {
            url: this.apiEndpoint,
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8', 'Accept': 'application/json' },
            body: JSON.stringify(orderDTO)
        };
    }

    parseServerResponse(rawJsonResponse) {
        const response = convertKeysToCamelCase(rawJsonResponse);
        const status = response?.status ?? 500;
        const orderId = response?.data?.orderId ?? 'UNKNOWN';
        if (!response || response.success !== true || Object.hasOwn(response, 'error')) {
            return { success: false, status, error: response?.error?.message ?? 'Помилка обробки замовлення сервером' };
        }
        return { success: true, status, orderId, confirmationMessage: `Дякуємо! Ваше замовлення #${orderId} успішно сформовано.` };
    }
}
