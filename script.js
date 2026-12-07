/*
  Artful Collective - Interactivity & Animations
  Features:
  - Sticky header transition on scroll
  - Mobile menu burger toggling
  - Intersection Observer for scroll-reveal animations
  - Smooth anchor link offset scrolling
  - Count-up statistics when scrolling into view
  - Subtle mouse-parallax effect for hero background graphics
*/

// Web3Forms configuration
const WEB3FORMS_ACCESS_KEY = "0b448041-8c7f-4983-ace4-c567e6f3792f";
const ADMIN_EMAIL = "jaswanth16117@gmail.com";

/**
 * Sends enrollment data via Web3Forms to email
 * @param {Object} details - Enrollment details
 */
async function sendEnrollmentEmail(details) {
  try {
    const formData = new FormData();
    
    // Add Web3Forms required fields
    formData.append('access_key', WEB3FORMS_ACCESS_KEY);
    formData.append('to_email', ADMIN_EMAIL);
    formData.append('subject', `New Enrollment: ${details.fullName} - ${details.program}`);
    formData.append('from_name', details.fullName);
    formData.append('reply_to', details.email || 'no-reply@artfulcollective.in');
    
    // Create formatted message
    const messageText = `
New Enrollment Application

=====================================
APPLICANT DETAILS
=====================================
Name: ${details.fullName}
Age: ${details.age}
Mobile: ${details.mobile}
Email: ${details.email || 'Not provided'}
City: ${details.city}

=====================================
PROGRAM DETAILS
=====================================
Program: ${details.program}
Preferred Batch: ${details.preferredBatch}
Experience Level: ${details.experience}

=====================================
DETAILS & DECLARATION
=====================================
${details.whyJoin || 'Not provided'}

Submitted: ${new Date().toLocaleString()}
    `;

    formData.append('message', messageText);

    if (details.fileInput) {
      formData.append('attachment', details.fileInput);
    }

    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      body: formData
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Failed to send email');
    }

    console.log('Enrollment email sent successfully to', ADMIN_EMAIL);
    return data;
  } catch (error) {
    console.error('Email submission error:', error);
    throw error;
  }
}

window.changeEventImage = function(btn, src) {
  const mainImg = document.getElementById('main-event-img');
  const wrapper = btn.closest('.workshop-detail-left-col')?.querySelector('.workshop-detail-image-wrapper') || document.querySelector('.workshop-detail-image-wrapper');
  
  if (wrapper) {
    if (src.toLowerCase().endsWith('.mp4')) {
      wrapper.innerHTML = `<video autoplay playsinline controls class="workshop-detail-image" id="main-event-img"><source src="${src}" type="video/mp4"></video>`;
    } else {
      wrapper.innerHTML = `<img src="${src}" alt="Gallery image preview" class="workshop-detail-image" id="main-event-img">`;
    }
  } else if (mainImg) {
    mainImg.src = src;
  }
  const thumbs = btn.parentElement ? btn.parentElement.querySelectorAll('.event-gallery-thumb') : document.querySelectorAll('.event-gallery-thumb');
  thumbs.forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
};

// --- Auto Slideshow System ---
// Images change after 2 seconds; Videos play in full until completion before changing to the next image.
function initAutoSlideshows() {
  const galleryGrids = document.querySelectorAll('.event-gallery-grid');
  galleryGrids.forEach(grid => {
    const thumbs = Array.from(grid.querySelectorAll('.event-gallery-thumb'));
    if (thumbs.length <= 1) return;

    let currentIndex = thumbs.findIndex(t => t.classList.contains('active'));
    if (currentIndex === -1) currentIndex = 0;

    let slideTimeout = null;
    let isHovered = false;

    const showItem = (index) => {
      currentIndex = index;
      const targetThumb = thumbs[currentIndex];
      if (!targetThumb) return;

      const onclickAttr = targetThumb.getAttribute('onclick');
      const match = onclickAttr ? onclickAttr.match(/'([^']+)'/) : null;
      const src = match ? match[1] : '';

      window.changeEventImage(targetThumb, src);

      if (slideTimeout) clearTimeout(slideTimeout);

      const wrapper = targetThumb.closest('.workshop-detail-left-col')?.querySelector('.workshop-detail-image-wrapper') || document.querySelector('.workshop-detail-image-wrapper');
      const videoEl = wrapper ? wrapper.querySelector('video') : null;

      if (videoEl && src.toLowerCase().endsWith('.mp4')) {
        videoEl.removeAttribute('loop');

        const onVideoEnded = () => {
          videoEl.removeEventListener('ended', onVideoEnded);
          if (!isHovered) {
            showNext();
          }
        };

        videoEl.addEventListener('ended', onVideoEnded);
        videoEl.play().catch(() => {});
      } else {
        // Image item: Wait 2 seconds then advance
        slideTimeout = setTimeout(() => {
          if (!isHovered) {
            showNext();
          }
        }, 2000);
      }
    };

    const showNext = () => {
      const nextIndex = (currentIndex + 1) % thumbs.length;
      showItem(nextIndex);
    };

    const parentContainer = grid.closest('.workshop-detail-left-col') || grid.closest('.workshop-detail-container');
    if (parentContainer) {
      parentContainer.addEventListener('mouseenter', () => {
        isHovered = true;
        if (slideTimeout) clearTimeout(slideTimeout);
        const videoEl = parentContainer.querySelector('video');
        if (videoEl) videoEl.pause();
      });
      parentContainer.addEventListener('mouseleave', () => {
        isHovered = false;
        const videoEl = parentContainer.querySelector('video');
        if (videoEl) {
          videoEl.play().catch(() => {});
        } else {
          showItem(currentIndex);
        }
      });
    }

    thumbs.forEach((t, i) => {
      t.addEventListener('click', () => {
        showItem(i);
      });
    });

    showItem(currentIndex);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initAutoSlideshows();

  // --- Global Fixed Background Graphics Injection ---
  // Inject one single overlay into <body>. CSS makes it position:fixed so it
  // always stays centered in the viewport regardless of scroll position.
  if (!document.querySelector('body > .hero-background-graphics')) {
    const graphicsHTML = `
      <!-- Floating Decorative SVG Canvas (Fixed Viewport Overlay) -->
      <div class="hero-background-graphics">
        <!-- Concentric Circles -->
        <svg class="graphic-circles" width="600" height="600" viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="300" cy="300" r="120" stroke="rgba(15, 29, 92, 0.08)" stroke-width="1"/>
          <circle cx="300" cy="300" r="180" stroke="rgba(15, 29, 92, 0.06)" stroke-width="1"/>
          <circle cx="300" cy="300" r="240" stroke="rgba(15, 29, 92, 0.04)" stroke-width="1" stroke-dasharray="4 4"/>
          <circle cx="340" cy="260" r="100" stroke="rgba(15, 29, 92, 0.05)" stroke-width="1"/>
        </svg>
        
        
        
        <!-- Flowy wave paths -->
        <svg class="graphic-waves" width="1440" height="400" viewBox="0 0 1440 400" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M-100 200 C300 120, 600 280, 1000 180 C1200 140, 1400 220, 1600 200" stroke="rgba(15, 29, 92, 0.04)" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M-100 240 C280 180, 580 340, 980 220 C1180 180, 1380 260, 1580 240" stroke="rgba(15, 29, 92, 0.03)" stroke-width="1" stroke-linecap="round"/>
        </svg>
      </div>
    `;
    document.body.insertAdjacentHTML('afterbegin', graphicsHTML);
  }


  // --- Lenis & Momentum Smooth Scroll Engine ---
  function initSmoothScrolling() {
    // Inject Lenis script if not already present
    if (!window.Lenis && !document.querySelector('script[src*="lenis"]')) {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/lenis@1.1.18/dist/lenis.min.js';
      script.onload = () => setupLenis();
      document.head.appendChild(script);
    } else if (window.Lenis) {
      setupLenis();
    }

    function setupLenis() {
      if (!window.Lenis) return;
      
      const lenis = new window.Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        smoothTouch: false,
        wheelMultiplier: 1,
        touchMultiplier: 1.5,
      });

      window.lenisInstance = lenis;

      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);

      lenis.on('scroll', () => {
        handleHeaderScroll();
      });
    }
  }

  initSmoothScrolling();

  // --- Sticky Header Scroll Effect ---
  const header = document.getElementById('main-header');
  const scrollThreshold = 50;

  const handleHeaderScroll = () => {
    const scrollY = window.lenisInstance ? window.lenisInstance.scroll : window.scrollY;
    if (scrollY > scrollThreshold) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };

  window.addEventListener('scroll', handleHeaderScroll);
  // Initial check on load
  handleHeaderScroll();


  // --- Mobile Menu Toggle ---
  const mobileToggle = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-links');
  const navItems = document.querySelectorAll('.nav-item');

  mobileToggle.addEventListener('click', () => {
    mobileToggle.classList.toggle('active');
    navMenu.classList.toggle('mobile-active');
    // Prevent body scrolling when mobile menu is open
    const isOpen = navMenu.classList.contains('mobile-active');
    document.body.style.overflow = isOpen ? 'hidden' : '';
    if (window.lenisInstance) {
      if (isOpen) window.lenisInstance.stop();
      else window.lenisInstance.start();
    }
  });

  // Close menu when clicking a link
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      mobileToggle.classList.remove('active');
      navMenu.classList.remove('mobile-active');
      document.body.style.overflow = '';
      if (window.lenisInstance) window.lenisInstance.start();
    });
  });


  // --- Smooth Scroll to Anchor with Offset ---
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      e.preventDefault();
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;

      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        const headerHeight = header ? header.offsetHeight : 80;
        
        if (window.lenisInstance) {
          window.lenisInstance.scrollTo(targetElement, {
            offset: -headerHeight,
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
          });
        } else {
          const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - headerHeight;
          window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
          });
        }
      }
    });
  });


  // --- Stagger Reveal Animation Delays ---
  // Automatically apply increasing delays to staggered grids for visual flow
  const staggerContainers = document.querySelectorAll('.disciplines-grid, .workshops-grid, .stats-grid');
  
  staggerContainers.forEach(container => {
    const items = container.querySelectorAll('.reveal-item, .discipline-card, .workshop-card');
    items.forEach((item, index) => {
      // Limit stagger to a maximum of 6 steps to avoid long queues
      const delayStep = Math.min(index % 6, 5) * 0.1;
      item.style.transitionDelay = `${delayStep}s`;
    });
  });


  // --- Intersection Observer for Scroll Reveals ---
  const revealElements = document.querySelectorAll('.reveal-item, .discipline-card, .workshop-card');

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        // Unobserve after revealing to clean up and keep performance high
        observer.unobserve(entry.target);
      }
    });
  }, {
    root: null, // viewport
    threshold: 0.15, // 15% visibility trigger
    rootMargin: '0px 0px -50px 0px' // bottom margin buffer
  });

  revealElements.forEach(el => revealObserver.observe(el));


  // --- Count-Up Statistics Animation ---
  const statsSection = document.querySelector('.stats-grid');
  const statNumbers = document.querySelectorAll('.stat-number');
  let statsAnimated = false;

  const countUp = (element) => {
    const target = parseFloat(element.getAttribute('data-target'));
    const decimals = parseInt(element.getAttribute('data-decimals') || '0');
    const suffix = element.getAttribute('data-suffix') || '';
    const duration = 2000; // 2 seconds animation
    const startTime = performance.now();

    const updateCount = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function: easeOutQuad
      const easedProgress = progress * (2 - progress);
      const currentValue = easedProgress * target;

      let formattedVal = currentValue.toFixed(decimals);
      if (decimals === 0 && target >= 100) {
        formattedVal = Math.floor(currentValue).toLocaleString('en-US');
      }

      element.textContent = formattedVal + suffix;

      if (progress < 1) {
        requestAnimationFrame(updateCount);
      } else {
        const finalVal = (decimals === 0 && target >= 100) ? Math.floor(target).toLocaleString('en-US') : target.toFixed(decimals);
        element.textContent = finalVal + suffix;
      }
    };

    requestAnimationFrame(updateCount);
  };

  const statsObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const numbers = entry.target.querySelectorAll('.stat-number');
        numbers.forEach(num => {
          if (!num.classList.contains('counted')) {
            num.classList.add('counted');
            countUp(num);
          }
        });
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1
  });

  // --- Impact Horizontal Marquee Seamless Clone ---
  const impactMarqueeTrack = document.querySelector('.community-marquee-track');
  if (impactMarqueeTrack) {
    const firstGroup = impactMarqueeTrack.querySelector('.community-marquee-group');
    if (firstGroup && impactMarqueeTrack.children.length === 1) {
      const clone = firstGroup.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      impactMarqueeTrack.appendChild(clone);
    }
  }

  document.querySelectorAll('.stats-grid, .impact-section, .impact-pie-container').forEach(sec => {
    statsObserver.observe(sec);
  });

  // --- Normal 2D Pie Slice & Stat Card Hover Synchronization ---
  const pieStatCards = document.querySelectorAll('.pie-stat-card');
  const pieSlices = document.querySelectorAll('.pie-slice');

  pieStatCards.forEach(card => {
    const sliceId = card.getAttribute('data-slice');
    const matchingSlice = document.querySelector(`.pie-slice[data-slice="${sliceId}"]`);

    card.addEventListener('mouseenter', () => {
      card.classList.add('highlighted');
      if (matchingSlice) matchingSlice.classList.add('highlighted');
    });

    card.addEventListener('mouseleave', () => {
      card.classList.remove('highlighted');
      if (matchingSlice) matchingSlice.classList.remove('highlighted');
    });
  });

  pieSlices.forEach(slice => {
    const sliceId = slice.getAttribute('data-slice');
    const matchingCard = document.querySelector(`.pie-stat-card[data-slice="${sliceId}"]`);

    slice.addEventListener('mouseenter', () => {
      slice.classList.add('highlighted');
      if (matchingCard) matchingCard.classList.add('highlighted');
    });

    slice.addEventListener('mouseleave', () => {
      slice.classList.remove('highlighted');
      if (matchingCard) matchingCard.classList.remove('highlighted');
    });
  });


  // --- Mouse Parallax Effect on Fixed Background Elements ---
  // Since the overlay is position:fixed and always centered, we only apply
  // subtle mouse-movement offsets to add depth. No scroll transforms needed.
  let mouseX = 0;
  let mouseY = 0;

  const circles = document.querySelector('.graphic-circles');
  const triangle = document.querySelector('.graphic-triangle');
  const watercolor = document.querySelector('.graphic-watercolor');

  if (circles || triangle || watercolor) {
    window.addEventListener('mousemove', (e) => {
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      mouseX = e.clientX - centerX;
      mouseY = e.clientY - centerY;

      if (circles) {
        circles.style.transform = `translate(${mouseX * -0.015}px, ${mouseY * -0.015}px) rotate(${window.scrollY * 0.08}deg)`;
      }
      if (triangle) {
        triangle.style.transform = `translate(${mouseX * 0.04}px, ${mouseY * 0.04}px) rotate(${mouseX * 0.02}deg)`;
      }
      if (watercolor) {
        watercolor.style.transform = `translate(${mouseX * -0.025}px, ${mouseY * -0.025}px)`;
      }
    });
  }








  // --- Handle Subscription Form Submission ---
  const subscribeForm = document.getElementById('subscribe-form');
  if (subscribeForm) {
    subscribeForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = subscribeForm.querySelector('input[type="email"]');
      if (emailInput.value) {
        alert(`Thank you for subscribing, ${emailInput.value}!`);
        emailInput.value = '';
      }
    });
  }

  // --- Custom Animated Select Dropdowns ---
  const customSelectGroups = document.querySelectorAll('.custom-select-group');
  
  customSelectGroups.forEach(group => {
    const trigger = group.querySelector('.custom-select-trigger');
    const optionsContainer = group.querySelector('.custom-select-options');
    const options = group.querySelectorAll('.custom-select-option');
    const hiddenInput = group.querySelector('input[type="hidden"]');
    const placeholder = group.querySelector('.custom-select-placeholder');
    const originalPlaceholderText = placeholder ? placeholder.textContent : '';

    // Toggle dropdown on trigger click
    if (trigger) {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        
        // Close other custom selects first
        customSelectGroups.forEach(otherGroup => {
          if (otherGroup !== group) {
            otherGroup.classList.remove('is-open');
          }
        });
        
        group.classList.toggle('is-open');
      });
    }

    // Check if it is a multi-select dropdown
    const isMultiSelect = group.classList.contains('custom-multiselect-group');

    if (isMultiSelect) {
      const checkboxes = group.querySelectorAll('input[type="checkbox"]');
      
      options.forEach(option => {
        const checkbox = option.querySelector('input[type="checkbox"]');

        // Div wrapper click toggles checkbox
        option.addEventListener('click', (e) => {
          e.stopPropagation();
          if (e.target !== checkbox && e.target.tagName !== 'LABEL') {
            if (checkbox) {
              const currentChecked = Array.from(checkboxes).filter(cb => cb.checked);
              if (!checkbox.checked && currentChecked.length >= 3 && group.id === 'group-artforms') {
                alert('You can select up to three art forms.');
                return;
              }
              checkbox.checked = !checkbox.checked;
            }
          }
          updateMultiSelectDisplay();
        });

        if (checkbox) {
          checkbox.addEventListener('change', (e) => {
            const currentChecked = Array.from(checkboxes).filter(cb => cb.checked);
            if (checkbox.checked && currentChecked.length > 3 && group.id === 'group-artforms') {
              checkbox.checked = false;
              alert('You can select up to three art forms.');
              return;
            }
            updateMultiSelectDisplay();
          });
        }
      });

      function updateMultiSelectDisplay() {
        const checkedBoxes = Array.from(checkboxes).filter(cb => cb.checked);
        const checkedValues = checkedBoxes.map(cb => {
          if (cb.value === 'Other') {
            // Find specify text input if it exists
            const parent = cb.closest('.form-checkbox-item') || cb.closest('.custom-select-option');
            const specInp = parent ? parent.querySelector('.form-group-text-input') : null;
            if (specInp && specInp.value.trim()) {
              return `Other: ${specInp.value.trim()}`;
            }
          }
          return cb.value;
        });

        if (checkedValues.length > 0) {
          if (placeholder) placeholder.textContent = checkedValues.join(', ');
          if (hiddenInput) {
            hiddenInput.value = checkedValues.join(', ');
            hiddenInput.dispatchEvent(new Event('change'));
          }
          group.classList.add('has-value');
          group.classList.remove('has-error');
        } else {
          if (placeholder) placeholder.textContent = originalPlaceholderText;
          if (hiddenInput) {
            hiddenInput.value = '';
            hiddenInput.dispatchEvent(new Event('change'));
          }
          group.classList.remove('has-value');
        }

        // Toggle selected styling on wrappers
        options.forEach(opt => {
          const cb = opt.querySelector('input[type="checkbox"]');
          if (cb && cb.checked) {
            opt.classList.add('selected');
          } else {
            opt.classList.remove('selected');
          }
        });

        // Trigger change triggers
        group.dispatchEvent(new Event('change'));
      }

      // Add specify input listeners
      const specifyInputs = group.querySelectorAll('.form-group-text-input');
      specifyInputs.forEach(specInp => {
        specInp.addEventListener('click', (e) => e.stopPropagation()); // prevent dropdown closing/toggling
        specInp.addEventListener('input', () => {
          updateMultiSelectDisplay();
        });
      });

    } else {
      // Select option click (Single Select Dropdown)
      options.forEach(option => {
        option.addEventListener('click', (e) => {
          e.stopPropagation();
          const value = option.getAttribute('data-value');
          
          // Set value
          if (hiddenInput) {
            hiddenInput.value = value;
            hiddenInput.dispatchEvent(new Event('change'));
          }
          
          // Set placeholder text
          if (placeholder) {
            placeholder.textContent = value;
          }
          
          // Mark as selected
          options.forEach(opt => opt.classList.remove('selected'));
          option.classList.add('selected');
          
          // Update states
          group.classList.add('has-value');
          group.classList.remove('is-open');
          group.classList.remove('has-error');
        });
      });
    }

    // Store references on the form reset event
    if (group.closest('form')) {
      group.closest('form').addEventListener('reset', () => {
        setTimeout(() => {
          if (placeholder) {
            placeholder.textContent = originalPlaceholderText;
          }
          group.classList.remove('has-value');
          group.classList.remove('is-open');
          group.classList.remove('has-error');
          options.forEach(opt => opt.classList.remove('selected'));
          
          if (isMultiSelect) {
            const checkboxes = group.querySelectorAll('input[type="checkbox"]');
            checkboxes.forEach(cb => cb.checked = false);
            const specifyInputs = group.querySelectorAll('.form-group-text-input');
            specifyInputs.forEach(specInp => specInp.value = '');
          } else {
            if (hiddenInput) hiddenInput.value = '';
          }
        }, 0);
      });
    }
  });

  // Close all custom dropdowns when clicking outside
  document.addEventListener('click', () => {
    customSelectGroups.forEach(group => {
      group.classList.remove('is-open');
    });
  });

  // --- Handle Enroll Form Submission & Validation ---
  const enrollForm = document.getElementById('enroll-form');
  const enrollFormWrapper = document.getElementById('enroll-form-wrapper');
  const enrollSuccess = document.getElementById('enroll-success');
  const successName = document.getElementById('success-name');
  const successProgram = document.getElementById('success-program');
  const successResetBtn = document.getElementById('success-reset-btn');

  if (enrollForm && enrollFormWrapper && enrollSuccess) {
    const ageInput = document.getElementById('age');
    const parentSection = document.getElementById('parent-guardian-section');
    const parentInputs = parentSection ? parentSection.querySelectorAll('input') : [];

    const prevExpYes = document.getElementById('prev-exp-yes');
    const prevExpNo = document.getElementById('prev-exp-no');
    const prevExpSpecify = document.getElementById('prev-experience-specify-group');

    const disabilityYes = document.getElementById('disability-yes');
    const disabilityNo = document.getElementById('disability-no');
    const disabilitySpecify = document.getElementById('disability-type-group');

    const photoInput = document.getElementById('photograph');
    const uploadStatus = document.getElementById('upload-status');

    // Auto-calculate age from DOB
    const dobInput = document.getElementById('dob');
    if (dobInput && ageInput) {
      dobInput.addEventListener('change', () => {
        if (dobInput.value) {
          const dobDate = new Date(dobInput.value);
          const today = new Date();
          let age = today.getFullYear() - dobDate.getFullYear();
          const monthDiff = today.getMonth() - dobDate.getMonth();
          
          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dobDate.getDate())) {
            age--;
          }
          
          ageInput.value = age > 0 ? age : 0;
          ageInput.dispatchEvent(new Event('input'));
          ageInput.closest('.form-group')?.classList.remove('has-error');
        }
      });
    }

    // Trigger parent guardian section based on age
    if (ageInput) {
      const parentNameLabel = document.getElementById('label-parent-name');
      const parentRelationshipLabel = document.getElementById('label-parent-relationship');
      const parentPhoneLabel = document.getElementById('label-parent-phone');
      const parentEmailLabel = document.getElementById('label-parent-email');
      const parentSignatureLabel = document.getElementById('label-parent-signature');

      const parentFields = [
        { input: document.getElementById('parent-name'), label: parentNameLabel, text: 'Parent / Guardian Name' },
        { input: document.getElementById('parent-relationship'), label: parentRelationshipLabel, text: 'Relationship' },
        { input: document.getElementById('parent-phone'), label: parentPhoneLabel, text: 'Phone Number' },
        { input: document.getElementById('parent-email'), label: parentEmailLabel, text: 'Email' },
        { input: document.getElementById('parent-signature'), label: parentSignatureLabel, text: 'Signature' }
      ];

      ageInput.addEventListener('input', () => {
        const age = parseInt(ageInput.value);
        if (age < 18) {
          parentFields.forEach(item => {
            if (item.input) item.input.setAttribute('required', 'true');
            if (item.label) item.label.textContent = item.text + ' *';
          });
        } else {
          parentFields.forEach(item => {
            if (item.input) {
              item.input.removeAttribute('required');
              item.input.closest('.form-group')?.classList.remove('has-error');
            }
            if (item.label) item.label.textContent = item.text;
          });
        }
      });
    }

    // Trigger previous experience specify block
    if (prevExpYes && prevExpNo && prevExpSpecify) {
      const togglePrevExp = () => {
        if (prevExpYes.checked) {
          prevExpSpecify.style.display = 'block';
        } else {
          prevExpSpecify.style.display = 'none';
          const specInp = document.getElementById('prev-experience-details');
          if (specInp) specInp.value = '';
        }
      };
      prevExpYes.addEventListener('change', togglePrevExp);
      prevExpNo.addEventListener('change', togglePrevExp);
    }

    // Trigger disability details block
    if (disabilityYes && disabilityNo && disabilitySpecify) {
      const toggleDisability = () => {
        if (disabilityYes.checked) {
          disabilitySpecify.style.display = 'block';
        } else {
          disabilitySpecify.style.display = 'none';
          const disInp = document.getElementById('disability-type');
          if (disInp) disInp.value = '';
        }
      };
      disabilityYes.addEventListener('change', toggleDisability);
      disabilityNo.addEventListener('change', toggleDisability);
    }

    // Photograph file status
    if (photoInput && uploadStatus) {
      photoInput.addEventListener('change', () => {
        if (photoInput.files.length > 0) {
          uploadStatus.textContent = `Selected: ${photoInput.files[0].name}`;
          uploadStatus.style.color = 'var(--color-text-primary)';
          uploadStatus.style.fontWeight = '500';
        } else {
          uploadStatus.textContent = `Choose file or drag & drop here`;
          uploadStatus.style.color = 'var(--color-text-muted)';
          uploadStatus.style.fontWeight = '400';
        }
      });
    }

    // Trigger City "Other" specify field
    const cityInput = document.getElementById('city');
    const cityOtherGroup = document.getElementById('city-other-group');
    const cityOther = document.getElementById('city-other');
    if (cityInput && cityOtherGroup && cityOther) {
      cityInput.addEventListener('change', () => {
        if (cityInput.value === 'Other') {
          cityOtherGroup.style.display = 'block';
          cityOther.setAttribute('required', 'true');
        } else {
          cityOtherGroup.style.display = 'none';
          cityOther.removeAttribute('required');
          cityOther.value = '';
          cityOtherGroup.classList.remove('has-error');
        }
      });
    }

    // Trigger State "Other" specify field
    const stateInput = document.getElementById('state');
    const stateOtherGroup = document.getElementById('state-other-group');
    const stateOther = document.getElementById('state-other');
    if (stateInput && stateOtherGroup && stateOther) {
      stateInput.addEventListener('change', () => {
        if (stateInput.value === 'Other') {
          stateOtherGroup.style.display = 'block';
          stateOther.setAttribute('required', 'true');
        } else {
          stateOtherGroup.style.display = 'none';
          stateOther.removeAttribute('required');
          stateOther.value = '';
          stateOtherGroup.classList.remove('has-error');
        }
      });
    }

    // Trigger Educational / Professional Details dynamic labels
    const eduCategory = document.getElementById('edu-category');
    const eduInstGroup = document.getElementById('edu-inst-group');
    const eduDeptGroup = document.getElementById('edu-dept-group');
    const eduInstInput = document.getElementById('education-work');
    const eduDeptInput = document.getElementById('department-course');
    const eduInstLabel = document.getElementById('label-education-work');
    const eduDeptLabel = document.getElementById('label-department-course');

    if (eduCategory && eduInstGroup && eduDeptGroup && eduInstInput && eduInstLabel && eduDeptLabel) {
      eduCategory.addEventListener('change', () => {
        const value = eduCategory.value;
        if (value) {
          eduInstGroup.style.display = 'block';
          eduDeptGroup.style.display = 'block';
          eduInstInput.setAttribute('required', 'true');

          if (value === 'School Student') {
            eduInstLabel.textContent = 'School Name *';
            eduDeptLabel.textContent = 'Class / Grade (if applicable)';
          } else if (value === 'College Student') {
            eduInstLabel.textContent = 'College Name *';
            eduDeptLabel.textContent = 'Department / Course (if applicable)';
          } else if (value === 'Working Professional') {
            eduInstLabel.textContent = 'Workplace & Designation *';
            eduDeptLabel.textContent = 'Department / Team (if applicable)';
          } else {
            eduInstLabel.textContent = 'Institution / Workplace Name *';
            eduDeptLabel.textContent = 'Role / Course (if applicable)';
          }
        } else {
          eduInstGroup.style.display = 'none';
          eduDeptGroup.style.display = 'none';
          eduInstInput.removeAttribute('required');
          eduInstInput.value = '';
          if (eduDeptInput) eduDeptInput.value = '';
          eduInstGroup.classList.remove('has-error');
        }
      });
    }

    // Form submission handler
    enrollForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      let isValid = true;

      // Validate required inputs
      const inputs = enrollForm.querySelectorAll('input[required]');
      inputs.forEach(input => {
        if (input.id === 'city-other' && cityOtherGroup && cityOtherGroup.style.display === 'none') {
          return;
        }
        if (input.id === 'state-other' && stateOtherGroup && stateOtherGroup.style.display === 'none') {
          return;
        }
        if (input.id === 'education-work' && eduInstGroup && eduInstGroup.style.display === 'none') {
          return;
        }

        const group = input.closest('.form-group');
        if (!input.value || !input.checkValidity()) {
          if (group) group.classList.add('has-error');
          isValid = false;
        } else {
          if (group) group.classList.remove('has-error');
        }
      });

      // Art forms checkbox validation (Select up to three checkboxes, at least one)
      const selectedArtforms = Array.from(enrollForm.querySelectorAll('input[name="artforms"]:checked')).map(cb => {
        if (cb.value === 'Other') {
          return `Other: ${document.getElementById('artforms-other-text').value.trim()}`;
        }
        return cb.value;
      });
      const artformsError = document.getElementById('artforms-error');
      if (selectedArtforms.length === 0 || selectedArtforms.length > 3) {
        if (artformsError) {
          artformsError.style.opacity = '1';
          artformsError.style.height = 'auto';
        }
        document.getElementById('group-artforms')?.classList.add('has-error');
        isValid = false;
      } else {
        if (artformsError) {
          artformsError.style.opacity = '0';
          artformsError.style.height = '0';
        }
        document.getElementById('group-artforms')?.classList.remove('has-error');
      }

      // Duration validation (at least one)
      const selectedDurations = Array.from(enrollForm.querySelectorAll('input[name="duration"]:checked')).map(cb => {
        if (cb.value === 'Other') {
          return `Other: ${document.getElementById('duration-other-text').value.trim()}`;
        }
        return cb.value;
      });
      const durationError = document.getElementById('duration-error');
      if (selectedDurations.length === 0) {
        if (durationError) {
          durationError.style.opacity = '1';
          durationError.style.height = 'auto';
        }
        document.getElementById('group-duration')?.classList.add('has-error');
        isValid = false;
      } else {
        if (durationError) {
          durationError.style.opacity = '0';
          durationError.style.height = '0';
        }
        document.getElementById('group-duration')?.classList.remove('has-error');
      }

      // Languages validation (at least one)
      const selectedLanguages = Array.from(enrollForm.querySelectorAll('input[name="languages"]:checked')).map(cb => {
        if (cb.value === 'Other') {
          return `Other: ${document.getElementById('languages-other-text').value.trim()}`;
        }
        return cb.value;
      });
      const languagesError = document.getElementById('languages-error');
      if (selectedLanguages.length === 0) {
        if (languagesError) {
          languagesError.style.opacity = '1';
          languagesError.style.height = 'auto';
        }
        languagesError.closest('.form-group')?.classList.add('has-error');
        isValid = false;
      } else {
        if (languagesError) {
          languagesError.style.opacity = '0';
          languagesError.style.height = '0';
        }
        languagesError.closest('.form-group')?.classList.remove('has-error');
      }

      // Consent checkboxes validation (must accept all)
      const consentBoxes = enrollForm.querySelectorAll('input[name="consent"]');
      let allConsentsChecked = true;
      consentBoxes.forEach(box => {
        if (!box.checked) allConsentsChecked = false;
      });
      const consentError = document.getElementById('consent-error');
      if (!allConsentsChecked) {
        if (consentError) {
          consentError.style.opacity = '1';
          consentError.style.height = 'auto';
        }
        consentError.closest('.form-group')?.classList.add('has-error');
        isValid = false;
      } else {
        if (consentError) {
          consentError.style.opacity = '0';
          consentError.style.height = '0';
        }
        consentError.closest('.form-group')?.classList.remove('has-error');
      }

      if (isValid) {
        const submitButton = enrollForm.querySelector('button[type="submit"]');
        const originalButtonText = submitButton ? submitButton.textContent : '';

        if (submitButton) {
          submitButton.disabled = true;
          submitButton.textContent = 'Submitting...';
        }

        // Retrieve field values
        const fullnameVal = document.getElementById('fullname').value.trim();
        const preferredNameVal = document.getElementById('preferredname').value.trim();
        const dobVal = document.getElementById('dob').value;
        const ageVal = document.getElementById('age').value;
        const genderVal = enrollForm.querySelector('input[name="gender"]:checked')?.value === 'Self-describe'
          ? `Self-describe: ${document.getElementById('gender-other-text').value.trim()}`
          : enrollForm.querySelector('input[name="gender"]:checked')?.value || 'Not selected';
        const mobileVal = document.getElementById('mobile').value.trim();
        const emailVal = document.getElementById('email').value.trim();
        const addressVal = document.getElementById('address').value.trim();

        // Dropdown inputs
        const cityDropdownVal = document.getElementById('city').value;
        const cityVal = cityDropdownVal === 'Other'
          ? `Other: ${document.getElementById('city-other').value.trim()}`
          : cityDropdownVal || 'Not selected';

        const stateDropdownVal = document.getElementById('state').value;
        const stateVal = stateDropdownVal === 'Other'
          ? `Other: ${document.getElementById('state-other').value.trim()}`
          : stateDropdownVal || 'Not selected';

        const pincodeVal = document.getElementById('pincode').value.trim();

        const eduCategoryVal = document.getElementById('edu-category').value || 'Not selected';
        const educationWorkVal = document.getElementById('education-work').value.trim() || 'N/A';
        const departmentCourseVal = document.getElementById('department-course').value.trim();

        const artformsVal = selectedArtforms.join(', ');
        const durationsVal = selectedDurations.join(', ');
        const experienceVal = enrollForm.querySelector('input[name="prev_experience"]:checked')?.value || 'No';
        const experienceDetailsVal = document.getElementById('prev-experience-details').value.trim();
        
        const languagesVal = selectedLanguages.join(', ');
        const disabilityVal = enrollForm.querySelector('input[name="disability"]:checked')?.value || 'No';
        const disabilityTypeVal = document.getElementById('disability-type').value.trim();
        
        const accessibilityVal = Array.from(enrollForm.querySelectorAll('input[name="accessibility_support"]:checked')).map(cb => {
          if (cb.value === 'Other') {
            return `Other: ${document.getElementById('accessibility-other-text').value.trim()}`;
          }
          return cb.value;
        }).join(', ') || 'None';

        const healthConditionsVal = document.getElementById('health-conditions').value.trim() || 'None';
        const healthAllergiesVal = document.getElementById('health-allergies').value.trim() || 'None';
        const healthInjuriesVal = document.getElementById('health-injuries').value.trim() || 'None';
        const healthMedsVal = document.getElementById('health-meds').value.trim() || 'None';

        const emergencyNameVal = document.getElementById('emergency-name').value.trim();
        const emergencyRelationshipVal = document.getElementById('emergency-relationship').value.trim();
        const emergencyPhoneVal = document.getElementById('emergency-phone').value.trim();
        const emergencyAltPhoneVal = document.getElementById('emergency-alt-phone').value.trim() || 'None';

        const interestsVal = Array.from(enrollForm.querySelectorAll('input[name="interests"]:checked')).map(cb => {
          if (cb.value === 'Other') {
            return `Other: ${document.getElementById('interests-other-text').value.trim()}`;
          }
          return cb.value;
        }).join(', ') || 'None';

        const goalsVal = Array.from(enrollForm.querySelectorAll('input[name="goals"]:checked')).map(cb => {
          if (cb.value === 'Other') {
            return `Other: ${document.getElementById('goals-other-text').value.trim()}`;
          }
          return cb.value;
        }).join(', ') || 'None';

        const referralVal = Array.from(enrollForm.querySelectorAll('input[name="referral"]:checked')).map(cb => {
          if (cb.value === 'Other') {
            return `Other: ${document.getElementById('referral-other-text').value.trim()}`;
          }
          return cb.value;
        }).join(', ') || 'None';

        const isUnder18 = parseInt(ageVal) < 18;
        const parentNameVal = isUnder18 ? document.getElementById('parent-name').value.trim() : 'N/A';
        const parentRelationshipVal = isUnder18 ? document.getElementById('parent-relationship').value.trim() : 'N/A';
        const parentPhoneVal = isUnder18 ? document.getElementById('parent-phone').value.trim() : 'N/A';
        const parentEmailVal = isUnder18 ? document.getElementById('parent-email').value.trim() : 'N/A';
        const parentSigVal = isUnder18 ? document.getElementById('parent-signature').value.trim() : 'N/A';

        const participantSigNameVal = document.getElementById('participant-sig-name').value.trim();
        const participantSigVal = document.getElementById('participant-sig').value.trim();
        const sigDateVal = document.getElementById('sig-date').value;

        // Compile detailed information into the whyjoin field
        const compiledDetails = `
Preferred Name: ${preferredNameVal || 'None'}
DOB: ${dobVal}
Gender: ${genderVal}
Residential Address: ${addressVal}, ${cityVal}, ${stateVal} - ${pincodeVal}
Educational / Professional details: [Category: ${eduCategoryVal}] ${educationWorkVal} ${departmentCourseVal ? '(' + departmentCourseVal + ')' : ''}
Previous Experience Details: ${experienceDetailsVal || 'None'}
Languages Spoken: ${languagesVal}
Accessibility Info: Person with disability? ${disabilityVal} ${disabilityTypeVal ? '(' + disabilityTypeVal + ')' : ''}. Support: ${accessibilityVal}
Health & Meds Info: Conditions: ${healthConditionsVal} | Allergies: ${healthAllergiesVal} | Injuries: ${healthInjuriesVal} | Emergency Meds: ${healthMedsVal}
Emergency Contact: Name: ${emergencyNameVal} | Relationship: ${emergencyRelationshipVal} | Phone: ${emergencyPhoneVal} | Alt Phone: ${emergencyAltPhoneVal}
Interests: ${interestsVal}
Learning Goals: ${goalsVal}
How they heard: ${referralVal}
For Participants Under 18:
- Parent/Guardian Name: ${parentNameVal} (${parentRelationshipVal})
- Parent Phone: ${parentPhoneVal} | Parent Email: ${parentEmailVal}
- Parent Signature: ${parentSigVal}
Declaration Consent: Accepted
Participant Name: ${participantSigNameVal}
Digital Signature: ${participantSigVal} on ${sigDateVal}
        `;

        try {
          const details = {
            fullname: fullnameVal,
            age: ageVal,
            mobile: mobileVal,
            email: emailVal,
            city: cityVal,
            program: artformsVal,
            batch: durationsVal,
            experience: experienceVal,
            whyjoin: compiledDetails.trim()
          };

          // Save to local server DB
          await fetch("http://localhost:3000/enroll", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(details)
          });

          // Prepare email package
          const emailPackage = {
            fullName: fullnameVal,
            age: ageVal,
            mobile: mobileVal,
            email: emailVal,
            city: cityVal,
            program: artformsVal,
            preferredBatch: durationsVal,
            experience: experienceVal,
            whyJoin: compiledDetails.trim(),
            fileInput: photoInput && photoInput.files.length > 0 ? photoInput.files[0] : null
          };

          // Send email via Web3Forms
          await sendEnrollmentEmail(emailPackage);

          // Update success screen text
          if (successName) successName.textContent = fullnameVal;
          if (successProgram) successProgram.textContent = artformsVal;

          enrollFormWrapper.classList.add('hidden-height');
          enrollSuccess.classList.remove('hidden-height');

          const enrollSection = document.getElementById('enroll');
          if (enrollSection) {
            enrollSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        } catch (error) {
          console.error('Enrollment submission error:', error);
          alert('We could not submit your application. Please try again later.');
        } finally {
          if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = originalButtonText;
          }
        }
      }
    });

    // Remove error highlights on interaction
    enrollForm.querySelectorAll('input').forEach(input => {
      input.addEventListener('input', () => {
        input.closest('.form-group')?.classList.remove('has-error');
      });
      input.addEventListener('change', () => {
        input.closest('.form-group')?.classList.remove('has-error');
      });
    });

    // Success reset handler
    if (successResetBtn) {
      successResetBtn.addEventListener('click', () => {
        enrollForm.reset();
        
        // Reset dynamic sections
        if (ageInput) ageInput.dispatchEvent(new Event('input'));
        if (prevExpSpecify) prevExpSpecify.style.display = 'none';
        if (disabilitySpecify) disabilitySpecify.style.display = 'none';
        if (uploadStatus) uploadStatus.textContent = 'Choose file or drag & drop here';
        
        enrollSuccess.classList.add('hidden-height');
        enrollFormWrapper.classList.remove('hidden-height');
        
        const enrollSection = document.getElementById('enroll');
        if (enrollSection) {
          enrollSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  }
});
