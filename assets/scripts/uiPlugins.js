function refreshIcons() {
    if (typeof window.lucide?.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

function initPromoSlider() {
    const sliderEl = document.getElementById('promoSwiper');
    if (!sliderEl || typeof window.Swiper !== 'function') {
        console.warn('Swiper не завантажено або слайдер відсутній.');
        return null;
    }
    const section = sliderEl.closest('.promo-section');
    return new window.Swiper(sliderEl, {
        slidesPerView: 1,
        spaceBetween: 16,
        loop: true,
        autoplay: { delay: 4000, disableOnInteraction: false, pauseOnMouseEnter: true },
        pagination: { el: section.querySelector('.swiper-pagination'), clickable: true },
        navigation: {
            nextEl: section.querySelector('.swiper-button-next'),
            prevEl: section.querySelector('.swiper-button-prev')
        },
        breakpoints: {
            640: { slidesPerView: 2, spaceBetween: 20 },
            1024: { slidesPerView: 3, spaceBetween: 24 }
        }
    });
}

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

function refreshScrollAnimations() {
    if (!document.body.classList.contains('no-aos') && typeof window.AOS?.refresh === 'function') {
        if (typeof window.AOS.refreshHard === 'function') window.AOS.refreshHard();
        window.AOS.refresh();
    }
}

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
