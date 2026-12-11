// Mobile Navigation Toggle
console.log('Script.js loaded successfully');
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOMContentLoaded event fired');
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.querySelector('.nav-menu');
    
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', function() {
            const isExpanded = this.getAttribute('aria-expanded') === 'true';
            this.setAttribute('aria-expanded', !isExpanded);
            navMenu.classList.toggle('active');
        });
        
        // Close menu when clicking outside
        document.addEventListener('click', function(event) {
            if (!navToggle.contains(event.target) && !navMenu.contains(event.target)) {
                navToggle.setAttribute('aria-expanded', 'false');
                navMenu.classList.remove('active');
            }
        });
        
        // Close menu when pressing Escape key
        document.addEventListener('keydown', function(event) {
            if (event.key === 'Escape') {
                navToggle.setAttribute('aria-expanded', 'false');
                navMenu.classList.remove('active');
            }
        });
    }

    // ---- Transparent nav (home page) + hide/show on scroll ----
    const pageHeader = document.querySelector('.page-header');
    const isHomePage = document.body.classList.contains('home-page');
    let lastScrollY = window.scrollY;
    const SCROLL_THRESHOLD = 8; // px delta required before reacting
    const TRANSPARENT_THRESHOLD = 80; // px from top before nav turns solid

    // Apply initial transparent state on home page
    if (isHomePage) {
        if (window.scrollY <= TRANSPARENT_THRESHOLD) {
            pageHeader.classList.remove('nav-scrolled');
        } else {
            pageHeader.classList.add('nav-scrolled');
        }
    }

    window.addEventListener('scroll', function () {
        const currentScrollY = window.scrollY;

        // ── Transparent ↔ solid transition (home page only) ──
        if (isHomePage) {
            if (currentScrollY <= TRANSPARENT_THRESHOLD) {
                pageHeader.classList.remove('nav-scrolled');
            } else {
                pageHeader.classList.add('nav-scrolled');
            }
        }

        // Always show nav when at the very top of the page
        if (currentScrollY <= 10) {
            pageHeader.classList.remove('nav-hidden');
            lastScrollY = currentScrollY;
            return;
        }

        // Scrolling DOWN — hide the nav
        if (currentScrollY > lastScrollY + SCROLL_THRESHOLD) {
            pageHeader.classList.add('nav-hidden');
            // Close mobile menu if it happens to be open
            if (navMenu && navToggle) {
                navMenu.classList.remove('active');
                navToggle.setAttribute('aria-expanded', 'false');
            }
        }
        // Scrolling UP — reveal the nav
        else if (currentScrollY < lastScrollY - SCROLL_THRESHOLD) {
            pageHeader.classList.remove('nav-hidden');
        }

        lastScrollY = currentScrollY;
    }, { passive: true });

    // ---- Scroll reveal (fade-and-rise) ----
    const revealElements = document.querySelectorAll('[data-reveal]');
    if (revealElements.length > 0) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -60px 0px'
        });
        revealElements.forEach(el => revealObserver.observe(el));
    }


    // Handle navigation links - allow external page navigation
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            
            // Check if it's an external page link (contains .html)
            if (href && href.includes('.html')) {
                // Allow normal navigation to external pages
                // Just close mobile menu if open
                if (navToggle && navMenu) {
                    navToggle.setAttribute('aria-expanded', 'false');
                    navMenu.classList.remove('active');
                }
                // Don't prevent default - let the link work normally
                return;
            }
            
            // For internal page anchors (starting with #), handle smooth scrolling
            if (href && href.startsWith('#')) {
                e.preventDefault();
                const targetSection = document.querySelector(href);
                
                if (targetSection) {
                    // Close mobile menu if open
                    if (navToggle && navMenu) {
                        navToggle.setAttribute('aria-expanded', 'false');
                        navMenu.classList.remove('active');
                    }
                    
                    targetSection.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            }
        });
    });
    
    // Quick Facts Accordion Functionality
    const accordionItems = document.querySelectorAll('.accordion-item');
    
    accordionItems.forEach(item => {
        const header = item.querySelector('.accordion-header');
        
        header.addEventListener('click', () => {
            // Close all other items
            accordionItems.forEach(otherItem => {
                if (otherItem !== item) {
                    otherItem.classList.remove('active');
                }
            });
            
            // Toggle current item
            item.classList.toggle('active');
        });
    });
    
    // Contact form submission (Formspree)
    const contactForm = document.querySelector('.contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            // Get form data for validation
            const formData = new FormData(this);
            const firstName = formData.get('firstName');
            const lastName = formData.get('lastName');
            const email = formData.get('email');
            const subject = formData.get('subject');
            const message = formData.get('message');
            
            // Basic validation
            if (!firstName || !lastName || !email || !subject || !message) {
                e.preventDefault();
                alert('Please fill in all fields.');
                return;
            }
            
            // Email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                e.preventDefault();
                alert('Please enter a valid email address.');
                return;
            }
            
            // Email subject line, e.g. "Velox 1 Website: Racing at a Meet"
            const subjectField = this.querySelector('#contact-email-subject');
            if (subjectField) {
                subjectField.value = 'Velox 1 Website: ' + subject;
            }

            // Show loading state
            const submitButton = this.querySelector('button[type="submit"]');
            const originalText = submitButton.textContent;
            submitButton.textContent = 'Sending...';
            submitButton.disabled = true;
            
            // Allow the form to submit to Formspree
            // Formspree will handle the submission and show success message
            // We'll reset the form after Formspree processes it
            setTimeout(() => {
                this.reset();
                submitButton.textContent = originalText;
                submitButton.disabled = false;
            }, 3000);
        });
    }
    
    // Stay Updated form submission (Formspree)
    const stayUpdatedForm = document.querySelector('#stay-updated-form');
    if (stayUpdatedForm) {
        stayUpdatedForm.addEventListener('submit', function(e) {
            // Get form data for validation
            const formData = new FormData(this);
            const name = formData.get('name');
            const email = formData.get('email');
            
            // Basic validation
            if (!name || !email) {
                e.preventDefault();
                alert('Please fill in both name and email fields.');
                return;
            }
            
            // Email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                e.preventDefault();
                alert('Please enter a valid email address.');
                return;
            }
            
            // Show loading state
            const submitButton = this.querySelector('button[type="submit"]');
            const originalText = submitButton.textContent;
            submitButton.textContent = 'Subscribing...';
            submitButton.disabled = true;
            
            // Allow the form to submit to Formspree
            // Formspree will handle the submission and show success message
            // We'll reset the form after Formspree processes it
            setTimeout(() => {
                this.reset();
                submitButton.textContent = originalText;
                submitButton.disabled = false;
            }, 3000);
        });
    }
    
    // Social links use native anchor href — no JS override needed
    

});

// Logo Animation V2 Logic with Intersection Observer
document.addEventListener('DOMContentLoaded', function() {
    const logoAnimationV2 = {
        elements: {
            vSeparate: document.getElementById('logo-v-separate'),
            oneSeparate: document.getElementById('logo-1-separate'),
            vOverlap: document.getElementById('logo-v-overlap'),
            oneOverlap: document.getElementById('logo-1-overlap'),
            part3: document.getElementById('logo-part3'),
            final: document.getElementById('logo-final')
        },
        
        isAnimating: false,
        animationInterval: null,
        
        // Initialize animation with intersection observer
        init: function() {
            // Check if logo elements exist
            if (!this.elements.vSeparate || !this.elements.oneSeparate) {
                console.warn('Logo elements not found - skipping initialization');
                return;
            }
            
            // Find the logo container (hero section)
            const logoContainer = document.querySelector('.hero');
            
            if (!logoContainer) {
                console.warn('Logo container not found');
                return;
            }
            
            // Create intersection observer with optimized timing
            let logoAnimationStartTimeout = null;
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !this.isAnimating) {
                        // Logo is in view, start animation after a delay
                        const delay = 800; // 800ms delay for desktop
                        
                        logoAnimationStartTimeout = setTimeout(() => {
                            this.startAnimation();
                        }, delay);
                    } else if (!entry.isIntersecting && this.isAnimating) {
                        // Logo is out of view, stop animation
                        this.stopAnimation();
                    } else if (!entry.isIntersecting && logoAnimationStartTimeout) {
                        // If user scrolls away before delay, clear timeout
                        clearTimeout(logoAnimationStartTimeout);
                        logoAnimationStartTimeout = null;
                    }
                });
            }, {
                threshold: 0.4, // Trigger when 40% of the logo is visible (better visibility)
                rootMargin: '0px 0px -100px 0px' // Trigger earlier for better timing
            });
            
            // Start observing the logo container
            observer.observe(logoContainer);
            
            // Initialize elements in reset state
            this.resetElements();
        },
        
        // Start the animation cycle
        startAnimation: function() {
            console.log('Starting animation cycle, isAnimating:', this.isAnimating);
            if (this.isAnimating) {
                console.log('Animation already running, skipping');
                return;
            }
            
            this.isAnimating = true;
            console.log('Animation started, calling startPhase1');
            this.startPhase1();
        },
        
        // Stop the animation cycle
        stopAnimation: function() {
            this.isAnimating = false;
            if (this.animationInterval) {
                clearTimeout(this.animationInterval);
                this.animationInterval = null;
            }
            this.resetElements();
        },
        
        // Reset all elements to initial state
        resetElements: function() {
            console.log('Resetting logo elements to initial state');
            
            // Hide overlap and part3 elements
            if (this.elements.vOverlap) {
                this.elements.vOverlap.style.opacity = '0';
                this.elements.vOverlap.style.display = 'none';
            }
            if (this.elements.oneOverlap) {
                this.elements.oneOverlap.style.opacity = '0';
                this.elements.oneOverlap.style.display = 'none';
            }
            if (this.elements.part3) {
                this.elements.part3.style.opacity = '0';
                this.elements.part3.style.display = 'none';
            }
            
            // Reset separate elements to initial positions
            if (this.elements.vSeparate) {
                this.elements.vSeparate.style.transform = 'translateX(-100%)';
                this.elements.vSeparate.style.opacity = '1';
                this.elements.vSeparate.style.display = 'block';
            }
            if (this.elements.oneSeparate) {
                this.elements.oneSeparate.style.transform = 'translateX(100%)';
                this.elements.oneSeparate.style.opacity = '1';
                this.elements.oneSeparate.style.display = 'block';
            }
            
            console.log('Logo elements reset complete');
        },
        
        // Start Phase 1 animation
        startPhase1: function() {
            if (!this.isAnimating) return;
            
            // V and 1 slide in from opposite sides
            // The CSS animations will handle the sliding motion
            
            // After animation completes, show the final logo and stop the cycle
            this.animationInterval = setTimeout(() => {
                if (this.isAnimating) {
                    this.showFinalLogo();
                    
                    // Stop the animation cycle - don't restart automatically
                    this.isAnimating = false;
                    console.log('Animation cycle complete - waiting for click to restart');
                }
            }, 2000); // Animation completes after 2 seconds
        },
        
        // Force restart animation (for click functionality)
        restartAnimation: function() {
            console.log('Restarting logo animation');
            
            // Stop any ongoing animation
            this.stopAnimation();
            
            // Clear any existing timeouts
            if (this.animationInterval) {
                clearTimeout(this.animationInterval);
                this.animationInterval = null;
            }
            
            // First, hide the final logo (if it's visible)
            if (this.elements.final) {
                this.elements.final.style.opacity = '0';
                this.elements.final.style.display = 'none';
                this.elements.final.style.visibility = 'hidden';
            }
            
            // Reset elements to initial state
            this.resetElements();
            
            // Force CSS animation restart by removing and re-adding classes
            if (this.elements.vSeparate) {
                this.elements.vSeparate.style.animation = 'none';
                this.elements.vSeparate.offsetHeight; // Trigger reflow
                this.elements.vSeparate.style.animation = null;
            }
            
            if (this.elements.oneSeparate) {
                this.elements.oneSeparate.style.animation = 'none';
                this.elements.oneSeparate.offsetHeight; // Trigger reflow
                this.elements.oneSeparate.style.animation = null;
            }
            
            // Shorter delay since we're not hiding everything
            setTimeout(() => {
                console.log('Starting animation after reset');
                this.startAnimation();
            }, 100);
        },
        
        // Hide all elements to prevent visual overlap
        hideAllElements: function() {
            console.log('Hiding all logo elements');
            
            // Hide all elements immediately
            Object.values(this.elements).forEach(element => {
                if (element) {
                    element.style.opacity = '0';
                    element.style.display = 'none';
                    element.style.visibility = 'hidden';
                }
            });
        },
        
        // Show final logo (for when animation completes)
        showFinalLogo: function() {
            console.log('Showing final logo');
            
            // Hide all other elements
            if (this.elements.vSeparate) this.elements.vSeparate.style.opacity = '0';
            if (this.elements.oneSeparate) this.elements.oneSeparate.style.opacity = '0';
            if (this.elements.vOverlap) this.elements.vOverlap.style.opacity = '0';
            if (this.elements.oneOverlap) this.elements.oneOverlap.style.opacity = '0';
            if (this.elements.part3) this.elements.part3.style.opacity = '0';
            
            // Show final logo by triggering the CSS animation
            if (this.elements.final) {
                // Reset the animation
                this.elements.final.style.animation = 'none';
                this.elements.final.offsetHeight; // Trigger reflow
                
                // Apply the same CSS animation as the original
                this.elements.final.style.animation = 'finalLogoCrossfade 0.3s ease-in-out forwards';
                this.elements.final.style.display = 'block';
                this.elements.final.style.visibility = 'visible';
            }
        }
    };
    
    // Initialize Logo Animation V2 only if logo elements exist
    console.log('Checking logo elements:', {
        vSeparate: logoAnimationV2.elements.vSeparate,
        oneSeparate: logoAnimationV2.elements.oneSeparate,
        container: document.querySelector('.logo-animation-v2-container')
    });
    
    // Add replay button functionality
    const replayButton = document.getElementById('replay-animation-btn');
    console.log('Replay button found:', replayButton);
    
    if (replayButton) {
        // Add click functionality to replay animation
        replayButton.addEventListener('click', function(e) {
            console.log('Replay button clicked - replaying animation', e);
            e.preventDefault();
            e.stopPropagation();
            
            // Force restart the animation
            if (logoAnimationV2.elements.vSeparate && logoAnimationV2.elements.oneSeparate) {
                logoAnimationV2.restartAnimation();
            } else {
                console.log('Logo elements not found for restart');
            }
        });
        
        console.log('Click event listener added to replay button');
    } else {
        console.log('Replay button not found');
    }
    
    // Initialize animation if elements exist
    if (logoAnimationV2.elements.vSeparate && logoAnimationV2.elements.oneSeparate) {
        console.log('Logo elements found - initializing animation');
        logoAnimationV2.init();
    } else {
        console.log('Logo animation disabled - elements not found');
    }
    
    // Modal Functionality for Stay Updated Form
    const modal = document.getElementById('stay-updated-modal');
    const modalOpenButton = document.getElementById('hero-cta-button');
    const navStayUpdatedButton = document.getElementById('nav-stay-updated');
    const modalCloseButton = document.getElementById('modal-close');
    const modalForm = document.getElementById('modal-stay-updated-form');
    
    // Open modal when hero CTA button is clicked
    if (modalOpenButton && modal) {
        modalOpenButton.addEventListener('click', function() {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden'; // Prevent background scrolling
        });
    }
    
    // Open modal when nav CTA button is clicked
    if (navStayUpdatedButton && modal) {
        navStayUpdatedButton.addEventListener('click', function() {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden'; // Prevent background scrolling
        });
    }
    
    // Close modal when close button is clicked
    if (modalCloseButton && modal) {
        modalCloseButton.addEventListener('click', function() {
            modal.classList.remove('active');
            document.body.style.overflow = ''; // Restore scrolling
        });
    }
    
    // Close modal when clicking outside the modal content
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    }
    
    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
    
    // Handle modal form submission
    if (modalForm) {
        modalForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Get form data for validation
            const formData = new FormData(this);
            const name = formData.get('name');
            const email = formData.get('email');
            
            // Basic validation
            if (!name || !email) {
                alert('Please fill in all required fields.');
                return;
            }
            
            if (!email.includes('@')) {
                alert('Please enter a valid email address.');
                return;
            }
            
            // Submit to Formspree
            fetch(this.action, {
                method: 'POST',
                body: formData,
                headers: {
                    'Accept': 'application/json'
                }
            })
            .then(response => {
                if (response.ok) {
                    // Show success message
                    alert('Thank you! You\'ve been added to our mailing list.');
                    
                    // Reset form
                    this.reset();
                    
                    // Close modal
                    if (modal) {
                        modal.classList.remove('active');
                        document.body.style.overflow = '';
                    }
                } else {
                    throw new Error('Network response was not ok');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('There was an error submitting your information. Please try again.');
            });
        });
    }
});

// ---- Event photo carousels (schedule page) ----
// Supports multiple independent carousels on the same page: each instance is
// scoped to its own .carousel container instead of relying on page-wide IDs.
document.querySelectorAll('.carousel').forEach(function (carousel) {
    const track   = carousel.querySelector('.carousel-track');
    if (!track) return;

    const slides  = track.querySelectorAll('.carousel-slide');
    const dots    = carousel.querySelectorAll('.carousel-dot');
    const prevBtn = carousel.querySelector('.carousel-prev');
    const nextBtn = carousel.querySelector('.carousel-next');
    const total   = slides.length;
    if (!total) return;

    let current   = 0;
    let autoTimer = null;

    function goTo(idx) {
        current = ((idx % total) + total) % total;
        track.style.transform = `translateX(-${current * 100}%)`;
        dots.forEach((d, i) => d.classList.toggle('active', i === current));
    }

    function startAuto() {
        autoTimer = setInterval(() => goTo(current + 1), 4500);
    }

    function resetAuto() {
        clearInterval(autoTimer);
        startAuto();
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { goTo(current - 1); resetAuto(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { goTo(current + 1); resetAuto(); });

    dots.forEach((dot, i) => {
        dot.addEventListener('click', () => { goTo(i); resetAuto(); });
    });

    // Pause on hover, resume on leave
    carousel.addEventListener('mouseenter', () => clearInterval(autoTimer));
    carousel.addEventListener('mouseleave', startAuto);

    // Touch / swipe support
    let touchStartX = 0;
    carousel.addEventListener('touchstart', e => {
        touchStartX = e.touches[0].clientX;
    }, { passive: true });
    carousel.addEventListener('touchend', e => {
        const diff = touchStartX - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 40) { goTo(diff > 0 ? current + 1 : current - 1); resetAuto(); }
    }, { passive: true });

    startAuto();
});

// Universal Links / App Links require a genuine anchor-element click to trigger
// reliably across all apps (LinkedIn and Instagram are strict about this).
// We simply strip target="_blank" on mobile so the OS can intercept the click
// and open the installed app silently, or fall through to the browser if not
// installed. On desktop we ensure target="_blank" so it opens a new tab.
function openSocialApp(event) {
    var isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (isMobile) {
        event.currentTarget.removeAttribute('target');
    } else {
        event.currentTarget.setAttribute('target', '_blank');
    }
    // Do NOT call preventDefault — let the native anchor click proceed so the
    // OS Universal Link / App Link interception can fire correctly.
}
