/* ==========================================
   PHOTOGRAPHY WEBSITE
   JavaScript Functionality
   File: script.js
   ========================================== */


/* ==========================================
   1. MOBILE NAVIGATION MENU
   Opens and closes the hamburger menu
   ========================================== */

const menuToggle = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");
const menuBackdrop = document.querySelector(".menu-backdrop");

function setMobileMenuOpen(isOpen) {
    if (!menuToggle || !mobileMenu) {
        return;
    }

    mobileMenu.classList.toggle("open", isOpen);
    if (menuBackdrop) {
        menuBackdrop.classList.toggle("open", isOpen);
    }

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu"
    );
}

if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", function () {
        setMobileMenuOpen(!mobileMenu.classList.contains("open"));
    });

    if (menuBackdrop) {
        menuBackdrop.addEventListener("click", function () {
            setMobileMenuOpen(false);
        });
    }

    mobileMenu.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
            setMobileMenuOpen(false);
        });
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && mobileMenu.classList.contains("open")) {
            setMobileMenuOpen(false);
            menuToggle.focus();
        }
    });
}


/* ==========================================
   2. SERVICE DROPDOWN & PACKAGE PREFILL
   Keeps select placeholder styling and dates synced
   ========================================== */

const serviceDropdown = document.querySelector("#service");

function syncServicePlaceholder() {
    if (!serviceDropdown) {
        return;
    }

    if (!serviceDropdown.value) {
        serviceDropdown.classList.add("placeholder-selected");
    } else {
        serviceDropdown.classList.remove("placeholder-selected");
    }
}

if (serviceDropdown) {
    serviceDropdown.addEventListener("change", syncServicePlaceholder);
    syncServicePlaceholder();
}

const bookingPackage = document.querySelector("#package");
const preferredDate = document.querySelector("#date");
const packageChoices = {
    sessionBasic: "Photo Session: Basic, KSh 3,000",
    sessionStandard: "Photo Session: Standard, KSh 6,000",
    sessionPremium: "Photo Session: Premium, KSh 10,000",
    eventCoverage: "Event Coverage, KSh 15,000",
    weddingPhotoBasic: "Wedding Photography: Basic, KSh 35,000",
    weddingPhotoSilver: "Wedding Photography: Silver, KSh 45,000",
    weddingPhotoPremium: "Wedding Photography: Premium, KSh 65,000",
    weddingPhotoVideoBasic: "Wedding Photo + Videography: Basic, KSh 100,000",
    weddingPhotoVideoPremium: "Wedding Photo + Videography: Premium, KSh 200,000",
    weddingPhotoVideoVip: "Wedding Photo + Videography: VIP, KSh 300,000"
};

if (preferredDate) {
    const today = new Date();
    const localToday = new Date(
        today.getTime() - today.getTimezoneOffset() * 60 * 1000
    ).toISOString().slice(0, 10);

    preferredDate.min = localToday;
}

document.querySelectorAll(".package-card [data-package]").forEach(function (link) {
    link.addEventListener("click", function () {
        if (bookingPackage) {
            bookingPackage.value = packageChoices[link.dataset.package] || "";
        }
        if (serviceDropdown && link.dataset.service) {
            serviceDropdown.value = link.dataset.service;
            syncServicePlaceholder();
        }
    });
});


/* ==========================================
   3. BOOKING FORM VALIDATION
   Validates and submits inquiries to the website backend
   ========================================== */

const bookingForm = document.querySelector(".booking-form");

if (bookingForm) {
    const submissionIdInput = bookingForm.querySelector("#submission-id");
    if (submissionIdInput && !submissionIdInput.value) {
        submissionIdInput.value =
            typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                ? crypto.randomUUID()
                : String(Date.now()) + "-" + Math.random().toString(36).slice(2);
    }

    bookingForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const status = bookingForm.querySelector(".booking-form-status");
        const submitButton = bookingForm.querySelector('button[type="submit"]');

        if (!bookingForm.checkValidity()) {
            bookingForm.reportValidity();
            return;
        }

        const nameInput = bookingForm.elements.name;
        const emailInput = bookingForm.elements.email;
        const phoneInput = bookingForm.elements.phone;
        const locationInput = bookingForm.elements.location;
        const dateInput = bookingForm.elements.date;
        const messageInput = bookingForm.elements.message;
        const honeypotInput = bookingForm.elements._honey;
        const phoneDigits = phoneInput.value.replace(/\D/g, "");

        if (honeypotInput && honeypotInput.value.trim()) {
            status.className = "booking-form-status is-error";
            status.textContent =
                "We couldn't process this request. Please contact the studio directly if you need help.";
            return;
        }

        if (!nameInput.value.trim()) {
            status.className = "booking-form-status is-error";
            status.textContent = "Please enter your name.";
            nameInput.focus();
            return;
        }

        if (!locationInput || !locationInput.value.trim()) {
            status.className = "booking-form-status is-error";
            status.textContent = "Please enter the event or service location.";
            if (locationInput) locationInput.focus();
            return;
        }

        if (dateInput) {
            const selectedDate = new Date(dateInput.value + "T00:00:00");
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const maxDate = new Date(today);
            maxDate.setFullYear(maxDate.getFullYear() + 5);

            if (!dateInput.value || Number.isNaN(selectedDate.getTime()) ||
                selectedDate < today || selectedDate > maxDate) {
                status.className = "booking-form-status is-error";
                status.textContent = "Please select a valid future event date.";
                dateInput.focus();
                return;
            }
        }

        if (phoneDigits.length < 7 || phoneDigits.length > 15) {
            status.className = "booking-form-status is-error";
            status.textContent = "Enter a phone number containing 7 to 15 digits.";
            phoneInput.focus();
            return;
        }

        if (messageInput.value.trim().length < 10) {
            status.className = "booking-form-status is-error";
            status.textContent = "Please add at least 10 characters of project detail.";
            messageInput.focus();
            return;
        }

        nameInput.value = nameInput.value.trim();
        emailInput.value = emailInput.value.trim();
        phoneInput.value = phoneInput.value.trim();
        messageInput.value = messageInput.value.trim();

        const originalButtonText = submitButton.textContent;
        const formData = new FormData(bookingForm);
        formData.set("_replyto", emailInput.value);
        const requestController = new AbortController();
        const requestTimeout = window.setTimeout(function () {
            requestController.abort();
        }, 20000);

        status.className = "booking-form-status";
        status.textContent = "Sending your inquiry...";
        submitButton.disabled = true;
        submitButton.textContent = "Sending...";
        bookingForm.setAttribute("aria-busy", "true");

        try {
            const endpoint = bookingForm.dataset.apiEndpoint;
            if (!endpoint) {
                throw new Error("The inquiry endpoint is not configured.");
            }

            if (window.location.protocol === "file:") {
                throw new Error(
                    "The booking form requires the website server to send inquiries. Please email cyrilsitati886@gmail.com or WhatsApp +254 792 758 384."
                );
            }

            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    Accept: "application/json"
                },
                body: formData,
                signal: requestController.signal
            });

            const contentType = (response.headers.get("content-type") || "").toLowerCase();
            if (!contentType.includes("application/json")) {
                if (response.status === 404 || response.status === 405) {
                    throw new Error(
                        "The booking service (/api/inquiries) is not running on this server. Run the ASP.NET Core server or contact cyrilsitati886@gmail.com / WhatsApp +254 792 758 384."
                    );
                }
                throw new Error(
                    "We couldn't confirm your inquiry was sent. Please email cyrilsitati886@gmail.com or WhatsApp +254 792 758 384."
                );
            }

            let result;
            try {
                result = await response.json();
            } catch (error) {
                throw new Error(
                    "We couldn't confirm your inquiry was sent. Please email cyrilsitati886@gmail.com or WhatsApp +254 792 758 384."
                );
            }

            if (!response.ok || String(result.success).toLowerCase() !== "true") {
                throw new Error(result.message || "The inquiry service did not accept the request.");
            }

            if (result.duplicate) {
                status.classList.add("is-success");
                status.textContent =
                    "This inquiry was already submitted. We will use the existing request.";
            } else {
                status.classList.add("is-success");
                status.textContent =
                    "Your inquiry was sent to CVN MEDIA HUB. We aim to respond within 24 hours.";
                bookingForm.reset();
                submissionIdInput.value =
                    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                        ? crypto.randomUUID()
                        : String(Date.now()) + "-" + Math.random().toString(36).slice(2);
            }
            syncServicePlaceholder();
        } catch (error) {
            console.error("Inquiry submission failed:", error.message);
            status.classList.add("is-error");
            if (error.name === "AbortError") {
                status.textContent =
                    "The request timed out. Please email cyrilsitati886@gmail.com or WhatsApp +254 792 758 384.";
            } else if (error instanceof TypeError) {
                status.textContent =
                    "Could not connect to the booking server. Please email cyrilsitati886@gmail.com or WhatsApp +254 792 758 384.";
            } else {
                status.textContent =
                    error.message ||
                    "We couldn't confirm your inquiry was sent. Please email cyrilsitati886@gmail.com or WhatsApp +254 792 758 384.";
            }
        } finally {
            window.clearTimeout(requestTimeout);
            submitButton.disabled = false;
            submitButton.textContent = originalButtonText;
            bookingForm.removeAttribute("aria-busy");
        }
    });
}


/* ==========================================
   4. STUDIO QUICK-ANSWER CHAT
   FAQ quick-chips and keyword answers
   ========================================== */

const chatToggle = document.querySelector(".chat-toggle");
const chatPanel = document.querySelector(".chat-panel");
const chatClose = document.querySelector(".chat-close");
const chatBackdrop = document.querySelector(".chat-backdrop");
const chatGrabber = document.querySelector(".chat-grabber");
const chatForm = document.querySelector(".chat-form");
const chatInput = document.querySelector("#chat-question");
const chatMessages = document.querySelector(".chat-messages");
const chatChips = document.querySelectorAll(".chat-chip");

const chatFaqRules = [
    {
        pattern: /\b(where|location|based|bungoma|nairobi|kenya|travel|outside|distance)\b/,
        answer:
            "CVN MEDIA HUB is based in Bungoma and Nairobi and covers events across Kenya. Travel outside our main service areas is quoted separately in your booking quote."
    },
    {
        pattern: /\b(deliver|delivery|turnaround|how long|ready|when|days|weeks)\b/,
        answer:
            "We deliver the packages listed on this page within 72 hours. We confirm custom coverage timing in your written quote before you book."
    },
    {
        pattern: /\b(wedding|bridal|marriage)\b.*\b(prices?|costs?|packages?|budget|how much|ksh|rate|fee|basic|silver|premium|vip)\b|\b(prices?|costs?|packages?|budget|how much|ksh|rate|fee|basic|silver|premium|vip)\b.*\b(wedding|bridal|marriage)\b/,
        answer:
            "Wedding photography packages: Basic is KSh 35,000, Silver is KSh 45,000, and Premium is KSh 65,000. Wedding photo + videography packages: Basic is KSh 100,000, Premium is KSh 200,000, and VIP is KSh 300,000. See the package cards for each tier's coverage and deliverables."
    },
    {
        pattern: /\b(photo session|portrait session|portraits?)\b.*\b(price|cost|package|budget|how much|ksh|rate|fee|basic|standard|premium)\b|\b(price|cost|package|budget|how much|ksh|rate|fee|basic|standard|premium)\b.*\b(photo session|portrait session|portraits?)\b/,
        answer:
            "Photo session packages: Basic is KSh 3,000 for 1 hour and 20 edited photos; Standard is KSh 6,000 for 2 hours and 50 edited photos; Premium is KSh 10,000 for 4 hours, 100 edited photos, and 5 prints."
    },
    {
        pattern: /\b(event coverage|event photography|full day event)\b.*\b(price|cost|package|budget|how much|ksh|rate|fee|basic|standard|premium)\b|\b(price|cost|package|budget|how much|ksh|rate|fee|basic|standard|premium)\b.*\b(event coverage|event photography|full day event)\b/,
        answer:
            "Full-day event coverage is KSh 15,000 and includes 200+ edited photos and a highlight slideshow. Tell us the event type, date, and location to confirm availability."
    },
    {
        pattern: /\b(price|prices|cost|costs|package|packages|budget|how much|ksh|rate|fee|basic|standard|premium|vip)\b/,
        answer:
            "Our listed packages include photo sessions from KSh 3,000, full-day event coverage at KSh 15,000, wedding photography from KSh 35,000, and wedding photo + videography from KSh 100,000. The package cards show inclusions and prices; custom coverage is quoted based on your requirements."
    },
    {
        pattern: /\b(book|booking|date|available|availability|reserve|deposit|pay|payment|cancel|reschedule)\b/,
        answer:
            "Share your date and location in the booking form below. We aim to reply within 24 hours with a quote and booking terms; a deposit secures your date, and the remaining balance is due before final delivery."
    },
    {
        pattern: /\b(video|videography|stream|streaming|live|funeral|edit)\b/,
        answer:
            "We offer event videography, creative video editing, and live streaming for funerals, weddings, and special occasions. Use the inquiry form or WhatsApp for a tailored quote."
    },
    {
        pattern: /\b(service|wedding|portrait|editorial|anniversary|event|family|birthday|corporate|baby shower|traditional|roracio|koito)\b/,
        answer:
            "CVN MEDIA HUB covers weddings, portraits, editorial sessions, birthdays, family and corporate events, baby showers, and traditional ceremonies like Roracio and Koito."
    },
    {
        pattern: /contact|whatsapp|talk|message|phone|call|email/,
        answer:
            "Reach us on WhatsApp at +254 792 758 384, email cyrilsitati886@gmail.com, or submit the booking inquiry form."
    }
];

function getChatAnswer(question) {
    const normalized = question.toLowerCase();
    const matched = chatFaqRules.find(function (rule) {
        return rule.pattern.test(normalized);
    });

    if (matched) {
        return matched.answer;
    }

    return "I can help with packages, locations & travel, booking & deposits, delivery time, and video/streaming. For custom requests, please send an inquiry or message us on WhatsApp (+254 792 758 384).";
}

function submitChatQuestion(rawQuestion) {
    if (!chatMessages) {
        return;
    }

    const question = rawQuestion.trim();
    if (!question) {
        return;
    }

    const userMessage = document.createElement("p");
    userMessage.className = "chat-message chat-message-user";
    userMessage.textContent = question;
    chatMessages.appendChild(userMessage);

    const assistantMessage = document.createElement("p");
    assistantMessage.className = "chat-message chat-message-assistant";
    assistantMessage.textContent = getChatAnswer(question);
    chatMessages.appendChild(assistantMessage);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function syncChatBackdrop() {
    if (chatBackdrop && chatPanel) {
        chatBackdrop.hidden =
            chatPanel.hidden || !window.matchMedia("(max-width: 760px)").matches;
    }
}

function closeChat() {
    if (chatPanel && chatToggle) {
        chatPanel.hidden = true;
        chatPanel.classList.remove("is-expanded");
        chatToggle.setAttribute("aria-expanded", "false");
        syncChatBackdrop();
    }
}

if (chatToggle && chatPanel) {
    chatToggle.addEventListener("click", function () {
        const isOpening = chatPanel.hidden;
        if (isOpening) {
            chatPanel.classList.remove("is-expanded");
        }
        chatPanel.hidden = !isOpening;
        chatToggle.setAttribute("aria-expanded", String(isOpening));
        syncChatBackdrop();

        if (isOpening && chatInput) {
            chatInput.focus();
        }
    });
}

if (chatBackdrop) {
    chatBackdrop.addEventListener("click", closeChat);
}

if (chatGrabber) {
    let grabberStartY = null;
    let didDragGrabber = false;

    chatGrabber.addEventListener("pointerdown", function (event) {
        grabberStartY = event.clientY;
        didDragGrabber = false;
        chatGrabber.setPointerCapture(event.pointerId);
    });

    chatGrabber.addEventListener("pointerup", function (event) {
        if (grabberStartY === null) {
            return;
        }

        const dragDistance = event.clientY - grabberStartY;
        grabberStartY = null;

        if (Math.abs(dragDistance) < 60) {
            return;
        }

        didDragGrabber = true;
        if (dragDistance > 0) {
            closeChat();
        } else if (chatPanel) {
            chatPanel.classList.add("is-expanded");
        }
    });

    chatGrabber.addEventListener("pointercancel", function () {
        grabberStartY = null;
    });

    chatGrabber.addEventListener("click", function (event) {
        if (didDragGrabber) {
            event.preventDefault();
            didDragGrabber = false;
            return;
        }

        closeChat();
    });
}

window.addEventListener("resize", syncChatBackdrop);

if (chatClose) {
    chatClose.addEventListener("click", function () {
        closeChat();
        if (chatToggle) {
            chatToggle.focus();
        }
    });
}

chatChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
        const question = chip.dataset.chatQuestion || chip.textContent;
        submitChatQuestion(question);
        if (chatInput) {
            chatInput.focus();
        }
    });
});

if (chatForm && chatInput && chatMessages) {
    chatForm.addEventListener("submit", function (event) {
        event.preventDefault();
        submitChatQuestion(chatInput.value);
        chatInput.value = "";
        chatInput.focus();
    });
}

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && chatPanel && !chatPanel.hidden) {
        closeChat();
        if (chatToggle) {
            chatToggle.focus();
        }
    }
});


/* ==========================================
   5. PORTFOLIO GALLERIES & LIGHTBOX
   Category view routing and accessible image viewer
   ========================================== */

const portfolioCategories = {
    wedding: {
        title: "Wedding Stories",
        introduction: "A celebration of vows, honest emotion and every fleeting moment shared between the people closest to you.",
        images: [
            { src: "assets/wedding-stories-main.jpeg", width: 736, height: 920, alt: "Bride and groom together during a wedding ceremony" },
            { src: "assets/wedding-stories-1.jpeg", width: 1067, height: 1284, alt: "Groom in a white suit and bride in a red dress pose outdoors" },
            { src: "assets/wedding-stories-2.jpeg", width: 1057, height: 1287, alt: "Couple in formalwear pose together outdoors at night" },
            { src: "assets/wedding-stories-3.jpeg", width: 2160, height: 2880, alt: "Woman holding a bouquet against a clear blue sky" },
            { src: "assets/wedding-stories-4.jpeg", width: 2160, height: 2700, alt: "Woman in a red dress poses beside tropical greenery" },
            { src: "assets/wedding-stories-5.jpeg", width: 1280, height: 853, alt: "Hands present a red gift box during a celebration" },
            { src: "assets/wedding-stories-6.jpeg", width: 735, height: 918, alt: "Guests gather around a table at a family celebration" }
        ]
    },
    portrait: {
        title: "Portrait Sessions",
        introduction: "Portrait stories planned with intention, natural direction and a focus on personality.",
        images: [
            { src: "assets/portrait-session-main.jpg", width: 933, height: 1400, alt: "Portrait of a person in traditional beaded attire outdoors" },
            { src: "assets/portrait-session-1.jpeg", width: 853, height: 1280, alt: "Man in a white suit poses against a dark green studio backdrop" },
            { src: "assets/portrait-session-2.jpeg", width: 2160, height: 2700, alt: "Woman in a red outfit poses on a garden walkway" },
            { src: "assets/portrait-session-3.jpeg", width: 2160, height: 2700, alt: "Portrait of a woman in red with greenery behind her" },
            { src: "assets/portrait-session-4.jpeg", width: 736, height: 1104, alt: "Close-up portrait of a woman holding a flower" },
            { src: "assets/portrait-session-5.jpeg", width: 853, height: 1280, alt: "Person in traditional clothing poses outdoors" }
        ]
    },
    editorial: {
        title: "Editorial Portrait",
        introduction: "A visual study of character, styling and atmosphere, shaped for expressive editorial storytelling.",
        images: [
            { src: "assets/editorial-portrait-main.jpeg", width: 736, height: 981, alt: "Camera display shows a portrait session preview" },
            { src: "assets/editorial-portrait-1.jpeg", width: 720, height: 720, alt: "Group of friends seated together for a studio portrait" },
            { src: "assets/editorial-portrait-2.jpeg", width: 736, height: 736, alt: "Five friends pose together in coordinated casual outfits" },
            { src: "assets/editorial-portrait-3.jpeg", width: 960, height: 1280, alt: "Woman in lilac poses beside garden plants" },
            { src: "assets/editorial-portrait-4.jpeg", width: 838, height: 1258, alt: "Two people walk through a wooded landscape" },
            { src: "assets/editorial-portrait-5.jpeg", width: 1080, height: 720, alt: "Colorfully dressed dancers perform at a celebration" },
            { src: "assets/editorial-portrait-6.jpeg", width: 720, height: 1080, alt: "Camera on a tripod records an indoor event" }
        ]
    },
    behind: {
        title: "Behind the Moment",
        introduction: "The preparation, observation and quiet activity that shape the final frame.",
        images: [
            { src: "assets/behind-the-moment-main.jpeg", width: 960, height: 1280, alt: "Photographer captures a young boy's portrait outdoors" },
            { src: "assets/behind-the-moment-1.jpeg", width: 853, height: 1280, alt: "Photographer frames a shot in a modern indoor corridor" },
            { src: "assets/behind-the-moment-2.jpeg", width: 853, height: 1280, alt: "Camera rests on a wooden stool in the studio" },
            { src: "assets/behind-the-moment-3.jpeg", width: 853, height: 1280, alt: "Photographer holds a camera above a flower garden" },
            { src: "assets/behind-the-moment-4.jpeg", width: 853, height: 1280, alt: "Aerial view of a forested mountain and winding shoreline" },
            { src: "assets/behind-the-moment-5.jpeg", width: 736, height: 552, alt: "Audience members sit together at a formal event" },
            { src: "assets/behind-the-moment-6.jpeg", width: 1280, height: 853, alt: "Video crew records an indoor event from behind the camera" }
        ]
    }
};

const portfolioButtons = document.querySelectorAll("[data-portfolio-category]");
const galleryPage = document.querySelector("#gallery-page");
const galleryBack = document.querySelector("#gallery-back");
const galleryTitle = document.querySelector("#gallery-title");
const galleryIntroduction = document.querySelector("#gallery-introduction");
const galleryCount = document.querySelector("#gallery-count");
const galleryGrid = document.querySelector("#gallery-grid");
const lightbox = document.querySelector("#lightbox");
const lightboxImage = document.querySelector("#lightbox-image");
const lightboxCaption = document.querySelector("#lightbox-caption");
const lightboxClose = document.querySelector("#lightbox-close");
const lightboxPrev = document.querySelector("#lightbox-prev");
const lightboxNext = document.querySelector("#lightbox-next");
let activeGalleryCategory = null;
let activeLightboxIndex = 0;
let lightboxTrigger = null;
let galleryTrigger = null;
let workScrollPosition = null;

function trapModalFocus(event, container) {
    if (event.key !== "Tab" || !container) {
        return;
    }

    const focusable = Array.from(
        container.querySelectorAll(
            'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
    );

    if (focusable.length === 0) {
        return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
}

function setMainPageHidden(isHidden) {
    document.querySelectorAll(
        ".site-header, body > main, .site-footer, .floating-contact, .chat-backdrop"
    ).forEach(function (element) {
        element.hidden = isHidden;
    });
    document.body.classList.toggle("gallery-open", isHidden);
}

function closeLightbox() {
    if (!lightbox || lightbox.hidden) {
        return;
    }

    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
    if (lightboxTrigger) {
        lightboxTrigger.focus();
        lightboxTrigger = null;
    }
}

function showLightboxImage(index) {
    if (!activeGalleryCategory || !lightboxImage || !lightboxCaption) {
        return;
    }

    const images = portfolioCategories[activeGalleryCategory].images;
    activeLightboxIndex = (index + images.length) % images.length;
    const image = images[activeLightboxIndex];
    lightboxImage.src = image.src;
    lightboxImage.width = image.width;
    lightboxImage.height = image.height;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent =
        portfolioCategories[activeGalleryCategory].title +
        ": " +
        (activeLightboxIndex + 1) +
        " / " +
        images.length;
}

function openLightbox(index, trigger) {
    if (!lightbox) {
        return;
    }

    lightboxTrigger = trigger;
    showLightboxImage(index);
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    if (lightboxClose) {
        lightboxClose.focus();
    }
}

function renderGallery(categoryKey) {
    const category = portfolioCategories[categoryKey];
    if (!category || !galleryPage || !galleryGrid) {
        return false;
    }

    activeGalleryCategory = categoryKey;
    galleryTitle.textContent = category.title;
    galleryIntroduction.textContent = category.introduction;
    galleryCount.textContent =
        category.images.length + (category.images.length === 1 ? " photograph" : " photographs");
    galleryGrid.replaceChildren();

    category.images.forEach(function (image, index) {
        const figure = document.createElement("figure");
        const button = document.createElement("button");
        const img = document.createElement("img");
        const caption = document.createElement("figcaption");

        figure.className = "gallery-item";
        button.type = "button";
        button.className = "gallery-image-button";
        button.setAttribute("aria-label", "View " + image.alt);
        img.src = image.src;
        img.width = image.width;
        img.height = image.height;
        img.alt = image.alt;
        img.loading = index === 0 ? "eager" : "lazy";
        img.decoding = "async";
        caption.textContent = String(index + 1).padStart(2, "0");
        button.appendChild(img);
        button.addEventListener("click", function () {
            openLightbox(index, button);
        });
        figure.append(button, caption);
        galleryGrid.appendChild(figure);
    });

    portfolioButtons.forEach(function (button) {
        button.setAttribute(
            "aria-expanded",
            String(button.dataset.portfolioCategory === categoryKey)
        );
    });

    galleryPage.hidden = false;
    setMainPageHidden(true);
    window.scrollTo({ top: 0, behavior: "instant" });
    galleryTitle.focus({ preventScroll: true });
    return true;
}

function closeGallery() {
    closeLightbox();
    if (galleryPage) {
        galleryPage.hidden = true;
    }
    setMainPageHidden(false);
    activeGalleryCategory = null;
    portfolioButtons.forEach(function (button) {
        button.setAttribute("aria-expanded", "false");
    });

    requestAnimationFrame(function () {
        if (typeof workScrollPosition === "number") {
            window.scrollTo({ top: workScrollPosition, behavior: "instant" });
        } else {
            const workSection = document.querySelector("#work");
            if (workSection) {
                workSection.scrollIntoView({ behavior: "instant", block: "start" });
            }
        }
        workScrollPosition = null;
        if (galleryTrigger) {
            galleryTrigger.focus({ preventScroll: true });
            galleryTrigger = null;
        }
    });
}

function openGallery(categoryKey, trigger) {
    workScrollPosition = window.scrollY;
    galleryTrigger = trigger || null;
    history.pushState(
        { galleryCategory: categoryKey, workScrollPosition: workScrollPosition },
        "",
        "#gallery/" + categoryKey
    );
    renderGallery(categoryKey);
}

function requestGalleryClose() {
    if (history.state && history.state.galleryCategory) {
        history.back();
    } else {
        history.pushState(null, "", "#work");
        closeGallery();
    }
}

const galleryCtaLink = document.querySelector(".gallery-cta-link");
if (galleryCtaLink) {
    galleryCtaLink.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeLightbox();
        if (galleryPage) {
            galleryPage.hidden = true;
        }
        setMainPageHidden(false);
        activeGalleryCategory = null;
        portfolioButtons.forEach(function (button) {
            button.setAttribute("aria-expanded", "false");
        });
        history.pushState(null, "", "#contact");
        const contactSection = document.querySelector("#contact");
        if (contactSection) {
            contactSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    });
}

portfolioButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        openGallery(button.dataset.portfolioCategory, button);
    });
});

if (galleryBack) {
    galleryBack.addEventListener("click", requestGalleryClose);
}

if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
}
if (lightboxPrev) {
    lightboxPrev.addEventListener("click", function () {
        showLightboxImage(activeLightboxIndex - 1);
    });
}
if (lightboxNext) {
    lightboxNext.addEventListener("click", function () {
        showLightboxImage(activeLightboxIndex + 1);
    });
}

if (lightbox) {
    lightbox.addEventListener("click", function (event) {
        if (event.target === lightbox) {
            closeLightbox();
        }
    });

    let touchStartX = null;
    let touchStartY = null;

    lightbox.addEventListener(
        "touchstart",
        function (event) {
            if (event.touches.length === 1) {
                touchStartX = event.touches[0].clientX;
                touchStartY = event.touches[0].clientY;
            }
        },
        { passive: true }
    );

    lightbox.addEventListener(
        "touchend",
        function (event) {
            if (touchStartX === null || touchStartY === null || event.changedTouches.length !== 1) {
                return;
            }

            const deltaX = event.changedTouches[0].clientX - touchStartX;
            const deltaY = event.changedTouches[0].clientY - touchStartY;
            touchStartX = null;
            touchStartY = null;

            if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
                if (deltaX < 0) {
                    showLightboxImage(activeLightboxIndex + 1);
                } else {
                    showLightboxImage(activeLightboxIndex - 1);
                }
            }
        },
        { passive: true }
    );
}

document.addEventListener("keydown", function (event) {
    if (lightbox && !lightbox.hidden) {
        if (event.key === "Escape") {
            closeLightbox();
        } else if (event.key === "ArrowLeft") {
            showLightboxImage(activeLightboxIndex - 1);
        } else if (event.key === "ArrowRight") {
            showLightboxImage(activeLightboxIndex + 1);
        } else if (event.key === "Tab") {
            trapModalFocus(event, lightbox);
        }
        return;
    }

    if (galleryPage && !galleryPage.hidden) {
        if (event.key === "Escape") {
            requestGalleryClose();
        } else if (event.key === "Tab") {
            trapModalFocus(event, galleryPage);
        }
    }
});

function handleGalleryHash() {
    const hashMatch = window.location.hash.match(/^#gallery\/([a-z]+)$/);
    if (hashMatch && portfolioCategories[hashMatch[1]]) {
        workScrollPosition =
            history.state && typeof history.state.workScrollPosition === "number"
                ? history.state.workScrollPosition
                : null;
        renderGallery(hashMatch[1]);
    } else if (galleryPage && !galleryPage.hidden) {
        closeGallery();
    }
}

window.addEventListener("popstate", handleGalleryHash);
window.addEventListener("hashchange", handleGalleryHash);
handleGalleryHash();


/* ==========================================
   6. SMOOTH NAVIGATION
   Scrolls smoothly to the selected section
   ========================================== */

const sectionLinks = document.querySelectorAll('a[href^="#"]');

sectionLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
        const targetId = link.getAttribute("href");

        if (!targetId || targetId === "#") {
            return;
        }

        const targetSection = document.querySelector(targetId);

        if (targetSection) {
            event.preventDefault();

            targetSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

            history.replaceState(null, "", targetId);
        }
    });
});


/* ==========================================
   7. CURRENT YEAR IN THE FOOTER
   Updates the copyright year automatically
   ========================================== */

const copyrightYear = document.querySelector("#copyright-year");

if (copyrightYear) {
    copyrightYear.textContent = new Date().getFullYear();
}


/* ==========================================
   8. ACTIVE NAVIGATION LINK & SCROLL REVEAL
   Highlights the section currently in view
   ========================================== */

const pageSections = document.querySelectorAll("main section[id]");
const desktopLinks = document.querySelectorAll(".nav-links a");
const desktopNavIds = new Set(
    Array.from(desktopLinks).map(function (link) {
        return link.getAttribute("href").slice(1);
    })
);

if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(
        function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting && desktopNavIds.has(entry.target.id)) {
                    const currentId = entry.target.id;

                    desktopLinks.forEach(function (link) {
                        const isCurrent = link.getAttribute("href") === "#" + currentId;
                        link.classList.toggle("active", isCurrent);
                    });
                }
            });
        },
        {
            rootMargin: "-35% 0px -55% 0px"
        }
    );

    pageSections.forEach(function (section) {
        sectionObserver.observe(section);
    });

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const revealTargets = document.querySelectorAll(
        ".hero-content, .section-heading, .about-heading, .about-lead, .about-pillar, " +
        ".photographer-grid > *, .signature-content, " +
        ".service-card, .package-card, .trust-card, " +
        ".booking-content, .booking-form"
    );

    if (!reduceMotion.matches) {
        document.body.classList.add("has-scroll-reveal");

        const revealObserver = new IntersectionObserver(
            function (entries, observer) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -5% 0px"
            }
        );

        revealTargets.forEach(function (target, index) {
            target.classList.add("scroll-reveal");
            const siblingIndex = Array.from(target.parentElement.children)
                .filter(function (sibling) {
                    return sibling.matches(
                        ".service-card, .package-card, .trust-card"
                    );
                })
                .indexOf(target);

            if (siblingIndex >= 0) {
                target.style.setProperty(
                    "--reveal-delay",
                    Math.min(siblingIndex, 5) * 70 + "ms"
                );
            } else if (target.matches(".hero-content")) {
                target.style.setProperty("--reveal-delay", "80ms");
            } else {
                target.style.setProperty("--reveal-delay", index % 2 * 60 + "ms");
            }

            revealObserver.observe(target);
        });
    }
}


/* ==========================================
   END OF PHOTOGRAPHY WEBSITE JAVASCRIPT
   ========================================== */
