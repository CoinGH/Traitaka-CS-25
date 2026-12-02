# Звіт до Лабораторної роботи №18

## Фрагмент коду перетворення ключів у snake_case

```javascript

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

```

Функція проходить по масивах і вкладених об’єктах та змінює назви ключів. Значення залишаються такими самими.

## Фрагмент коду глибокого заморожування

```javascript

function deepFreeze(targetObject) {
    if (targetObject === null || typeof targetObject !== 'object') return targetObject;
    for (const key of Object.getOwnPropertyNames(targetObject)) {
        deepFreeze(targetObject[key]);
    }
    return Object.freeze(targetObject);
}

```

На відміну від звичайного `Object.freeze()`, рекурсивний обхід заморожує також вкладені об’єкти та масиви DTO.

## Фрагмент коду buildOrderDTO()

```javascript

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

```

Спочатку створюється окрема копія кошика, потім дані форми очищуються, а кількість і ціна приводяться до числових типів. Порожні необов’язкові поля верхнього рівня прибираються. Наприкінці ключі перетворюються на `snake_case`, а DTO заморожується.

## Фрагмент коду відправки форми

```javascript

if (orderForm) {
    orderForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const formData = Object.fromEntries(new FormData(orderForm).entries());
        const name = formData.clientName.trim().replace(/\s+/g, ' ');
        const phone = formData.clientPhone.replace(/[\s()\-]/g, '');
        const email = formData.clientEmail.trim().toLowerCase();
        if (!validateCheckoutForm(name, phone, email)) return;

        try {
            orderDTO = orderService.buildOrderDTO(formData, cart);
            const requestConfig = orderService.prepareRequestPayload(orderDTO);
            console.log('Заморожений DTO:', orderDTO);
            console.log('Payload для fetch():', requestConfig);
            dtoPreviewOutput.textContent = JSON.stringify(orderDTO, null, 2);
            document.getElementById('dtoPreviewBox').open = true;
            copyDtoBtn.disabled = false;

            const mockServerResponse = {
                success: true,
                status: 201,
                data: { order_id: `ORD-${Date.now()}`, created_at: new Date().toISOString() }
            };
            const result = orderService.parseServerResponse(mockServerResponse);
            const subtotal = cart.reduce((sum, item) => sum + item.productPrice * item.quantity, 0);
            const discount = formData.orderPromo.trim().toUpperCase() === 'SALE10' ? Math.round(subtotal * 10) / 100 : 0;
            const confirmation = `${result.confirmationMessage} Орієнтовна сума: $${(subtotal - discount).toFixed(2)}.`;
            if (result.success) {
                alert(confirmation);
                clearCart();
                sessionStorage.removeItem(DRAFT_ORDER_KEY);
                orderForm.reset();
            } else {
                alert(result.error);
            }
        } catch (error) {
            console.error('Помилка підготовки замовлення:', error.message);
            alert(error.message);
        }
    });
}

```

З форми отримуємо дані через `FormData`, після валідації формуємо DTO і виводимо JSON у консоль та на сторінку. Відповідь сервера поки що імітується, фактичного HTTP-запиту немає. Після успішної імітації очищуємо кошик та чернетку.

## Скриншот експерименту з копіюванням

![Фото для звіту](_screenshots/screenshot18_0.png)

## Скриншот попереднього перегляду DTO

![Фото для звіту](_screenshots/screenshot18_1.png)
![Фото для звіту](_screenshots/screenshot18_11.png)

## Скриншот перевірки Object.isFrozen()

![Фото для звіту](_screenshots/screenshot18_2.png)

## Додаткові завдання

### Зворотне перетворення ключів

```javascript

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

```

Відповідь сервера переводиться у `camelCase` перед обробкою.

### Очищення товару для кошика

```javascript

    sanitizeProductForCart(product) {
        const { description, rating, ...cartSnapshot } = product;
        const { id, image, title, price } = cartSnapshot;
        return { productId: id, productImage: image, productTitle: title, productPrice: price, quantity: 1 };
    }

```

У кошику залишаються лише потрібні поля. Опис і рейтинг не зберігаються.

### Порівняння об’єктів

```javascript

function diffObjects(prevObj, nextObj) {
    return Object.fromEntries(Object.entries(nextObj).filter(([key, value]) =>
        !Object.hasOwn(prevObj, key) || !Object.is(prevObj[key], value)));
}

```

Функція повертає нові та змінені властивості верхнього рівня.

### Копіювання JSON DTO

```javascript

copyDtoBtn.addEventListener('click', async () => {
    if (!orderDTO) return;
    try {
        await navigator.clipboard.writeText(JSON.stringify(orderDTO, null, 2));
        alert('DTO скопійовано в буфер обміну');
    } catch (error) {
        console.error(error.message);
        window.prompt('Скопіюйте JSON DTO:', JSON.stringify(orderDTO, null, 2));
    }
});

```

Кнопка копіює JSON через Clipboard API.

![Фото для звіту](_screenshots/screenshot18_3.png)
![Фото для звіту](_screenshots/screenshot18_4.png)

## Відповіді на питання:

1. __У чому різниця між Stack і Heap та чому однакові за вмістом об’єкти не рівні через ===?__

У спрощеній моделі стек містить локальні значення та посилання, а об’єкти розміщуються в купі. Оператор `===` порівнює посилання на об’єкти, а не їхній вміст, тому два окремо створені об’єкти не рівні.

2. __Чому const не захищає властивості об’єкта та чим Object.freeze() відрізняється від deepFreeze()?__

`const` забороняє присвоїти змінній інше посилання, але не змінювати сам об’єкт. `Object.freeze()` захищає тільки перший рівень, а `deepFreeze()` рекурсивно заморожує вкладені структури.

3. __Коли достатньо поверхневого копіювання, а коли потрібне глибоке?__

Поверхневого достатньо, коли змінюємо тільки верхній рівень або не змінюємо вкладені об’єкти. Для незалежної роботи з вкладеними даними треба глибоке копіювання.

4. __Які обмеження JSON-клонування і переваги structuredClone()?__

Через JSON дата стає рядком, `undefined` у властивостях зникає, циклічні посилання викликають помилку. `structuredClone()` зберігає Date, undefined та циклічні посилання, але не клонує функції.

5. __Навіщо поєднувати Object.entries() і Object.fromEntries() з map() та filter()?__

`entries()` перетворює об’єкт на масив пар. Через `map()` можна змінити пари, через `filter()` відкинути зайві, а `fromEntries()` збирає результат назад в об’єкт.

6. __Як працює Options Object та для чого = {}?__

Замість кількох позиційних аргументів передаємо об’єкт налаштувань. Деструктуризація задає значення окремих полів за замовчуванням, а `= {}` дозволяє викликати функцію взагалі без аргументу.

7. __Що таке DTO та навіщо очищувати дані перед відправкою?__

DTO — це об’єкт для передачі даних між клієнтом і сервером. Серверу не потрібні картинки та інші візуальні поля. Типи треба привести до очікуваних, а назви ключів до формату API. Остаточну ціну повинен визначати сервер.

8. __Навіщо Object.hasOwn(), ?. та ???__

`Object.hasOwn()` перевіряє власну властивість об’єкта незалежно від його прототипу. `?.` дозволяє без помилки читати вкладені властивості, а `??` підставляє запасне значення лише для `null` або `undefined`.

