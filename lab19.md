# Звіт до Лабораторної роботи №19

## Фрагмент коду підключення CDN

```html

    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.css" crossorigin="anonymous">
    <link rel="stylesheet" href="https://unpkg.com/aos@2.3.4/dist/aos.css" crossorigin="anonymous">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/toastify-js@1.12.0/src/toastify.min.css" crossorigin="anonymous">
    <link rel="stylesheet" href="./assets/css/style.css?v=19.1">
    <script src="https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.js" crossorigin="anonymous"></script>
    <script src="https://unpkg.com/aos@2.3.4/dist/aos.js" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/npm/toastify-js@1.12.0/src/toastify.js" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/npm/lucide@0.460.0/dist/umd/lucide.min.js" crossorigin="anonymous"></script>
    <script src="assets/scripts/orderService.js"></script>
    <script src="assets/scripts/uiPlugins.js?v=19.1"></script>
    <script src="assets/scripts/main.js?v=19.1"></script>

```

Стилі бібліотек підключаються перед власними стилями, а скрипти CDN перед локальними скриптами. Версії бібліотек зафіксовані в адресах.

## Фрагмент коду initPromoSlider()

```javascript

function initPromoSlider() {
    const sliderEl = document.getElementById('promoSwiper');
    if (!sliderEl || typeof window.Swiper !== 'function') {
        console.warn('Swiper не завантажено або слайдер відсутній.');
        return null;
    }
    return new window.Swiper(sliderEl, {
        slidesPerView: 1,
        spaceBetween: 16,
        loop: true,
        autoplay: { delay: 4000, disableOnInteraction: false, pauseOnMouseEnter: true },
        pagination: { el: '.swiper-pagination', clickable: true },
        navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
        breakpoints: {
            640: { slidesPerView: 2, spaceBetween: 20 },
            1024: { slidesPerView: 3, spaceBetween: 24 }
        }
    });
}

```

Swiper показує один, два або три слайди залежно від ширини вікна. Є автопрокрутка, стрілки та пагінація.

## Фрагмент коду refreshIcons()

```javascript

function refreshIcons() {
    if (typeof window.lucide?.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

```

Lucide замінює позначені елементи на SVG. Функція викликається знову після перемальовування товарів та кошика.

## Фрагмент коду showToast()

```javascript

function showToast(message, type = 'info') {
    if (typeof window.Toastify !== 'function') {
        console.log(`[Toast ${type}]:`, message);
        return;
    }
    const backgroundByType = {
        success: 'linear-gradient(135deg, #16a34a, #15803d)',
        error: 'linear-gradient(135deg, #dc2626, #b91c1c)',
        info: 'linear-gradient(135deg, #2563eb, #1d4ed8)'
    };
    window.Toastify({
        text: message,
        duration: 3200,
        close: true,
        gravity: 'top',
        position: 'right',
        stopOnFocus: true,
        escapeMarkup: true,
        style: { background: backgroundByType[type] || backgroundByType.info, borderRadius: '8px', fontSize: '14px' }
    }).showToast();
}

```

Toastify показує неблокуючі повідомлення різного типу. Якщо бібліотека недоступна, повідомлення виводиться в консоль.

## Скриншот інтерфейсу у світлій темі

![Фото для звіту](_screenshots/screenshot19_0.png)

## Скриншот інтерфейсу у темній темі

![Фото для звіту](_screenshots/screenshot19_1.png)

## Скриншот сповіщення після оформлення замовлення

![Фото для звіту](_screenshots/screenshot19_2.png)

## Скриншот Network із CDN-ресурсами

![Фото для звіту](_screenshots/screenshot19_3.png)

## Додаткові завдання

### Додавання товару зі слайдера

```javascript

document.getElementById('promoSwiper').addEventListener('click', event => {
    const button = event.target.closest('.promo-buy');
    if (button) addToCart(Number(button.dataset.productId));
});

```

Кнопка передає ID товару в наявну функцію `addToCart()`.

### Врахування налаштувань анімацій

```javascript

function initScrollAnimations() {
    if (typeof window.AOS?.init !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.body.classList.add('no-aos');
        return;
    }
    try {
        window.AOS.init({ duration: 550, easing: 'ease-out-cubic', once: true, offset: 40 });
    } catch (error) {
        document.body.classList.add('no-aos');
        console.warn(error.message);
    }
}

```

Якщо в системі увімкнено зменшення руху, AOS не запускається, а картки залишаються видимими.

### Сповіщення про копіювання DTO

```javascript

showToast('DTO скопійовано в буфер обміну', 'info');

```

![Фото для звіту](_screenshots/screenshot19_4.png)
![Фото для звіту](_screenshots/screenshot19_5.png)
![Фото для звіту](_screenshots/screenshot19_6.png)

## Відповіді на питання:

1. __Що таке CDN та які його переваги і ризики?__

CDN — це мережа серверів для доставки ресурсів. Можна швидко підключити бібліотеки без завантаження їх у репозиторій, але сайт залежить від доступності сторонніх серверів та цілісності файлів.

2. __Чому варто фіксувати версію бібліотеки, а не використовувати @latest?__

Нова версія може змінити API або поведінку. Фіксована версія дозволяє отримувати передбачуваний результат.

3. __Для чого integrity та crossorigin="anonymous"?__

`integrity` містить контрольний хеш ресурсу: браузер відмовиться виконувати файл, якщо хеш не збігається. `crossorigin="anonymous"` дозволяє завантаження з іншого домену без передавання облікових даних цьому домену, якщо сервер дозволяє CORS.

4. __Чому важливий порядок підключення CSS і JavaScript?__

Власні стилі після CSS бібліотек можуть перевизначити їхні правила. JS бібліотек має завантажитися раніше коду, який викликає їхні функції.

5. __Навіщо повторно викликати lucide.createIcons() та AOS.refresh()?__

Після `innerHTML` утворюються нові елементи. Lucide повинен перетворити їх на SVG, а AOS оновити інформацію про елементи та їхнє розташування.

6. __Навіщо перевіряти наявність зовнішніх плагінів?__

При недоступному CDN прямий виклик може спричинити виняток і зупинити роботу коду. Перевірка дозволяє залишити базові функції магазину доступними.

7. __Коли CDN достатньо, а коли краще npm та збирач?__

CDN зручний для навчальних робіт, прототипів та простих сайтів. У великих проєктах npm і збирач забезпечують контроль версій, локальну доставку ресурсів та оптимізацію розміру коду.

