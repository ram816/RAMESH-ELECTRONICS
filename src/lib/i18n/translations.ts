import type { RepairStatus, SupportedLanguage } from "@/lib/types";

export const SUPPORTED_LANGUAGES: readonly {
  code: SupportedLanguage;
  nativeLabel: string;
  shortLabel: string;
}[] = [
  { code: "en-IN", nativeLabel: "English", shortLabel: "EN" },
  { code: "hi-IN", nativeLabel: "हिन्दी", shortLabel: "हिं" },
  { code: "kn-IN", nativeLabel: "ಕನ್ನಡ", shortLabel: "ಕನ್ನಡ" },
] as const;

export interface TranslationDictionary {
  meta: {
    title: string;
    tagline: string;
  };
  a11y: {
    skipToContent: string;
    mainNav: string;
    languageSwitcher: string;
    openCart: string;
    openMenu: string;
    closeMenu: string;
    closeDialog: string;
    searchProducts: string;
    videoPlayerRegion: string;
    playVideo: string;
    pauseVideo: string;
    muteVideo: string;
    unmuteVideo: string;
    replayVideo: string;
    dismissVideo: string;
    seekVideo: string;
    openAssistant: string;
    closeAssistant: string;
    startVoiceInput: string;
    stopVoiceInput: string;
    readAloud: string;
    stopReading: string;
  };
  banners: {
    sandboxMode: string;
    ownerVerifyNotice: string;
    legalReviewNotice: string;
  };
  nav: {
    home: string;
    catalogue: string;
    repairs: string;
    trackRepair: string;
    about: string;
    contact: string;
    cart: string;
    admin: string;
    legal: string;
  };
  home: {
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    shopCatalogueCta: string;
    bookRepairCta: string;
    callStoreCta: string;
    whatsappCta: string;
    featuredTitle: string;
    featuredSubtitle: string;
    viewAllProducts: string;
    repairHighlightsTitle: string;
    repairHighlightsDesc: string;
    shopGalleryTitle: string;
    shopGalleryPending: string;
    trustGenuine: string;
    trustTransparent: string;
    trustLocalService: string;
    trustPrivacy: string;
  };
  about: {
    title: string;
    intro: string;
    missionTitle: string;
    missionBody: string;
    servicesTitle: string;
    servicesList: string[];
    verifyChecklistTitle: string;
    verifyChecklistBody: string;
  };
  contact: {
    title: string;
    subtitle: string;
    phoneLabel: string;
    whatsappLabel: string;
    addressLabel: string;
    hoursLabel: string;
    hoursValue: string;
    mapTitle: string;
    openInMaps: string;
    verifyReminder: string;
    mediaSectionTitle: string;
    mediaPendingNotice: string;
  };
  catalogue: {
    title: string;
    searchPlaceholder: string;
    allCategories: string;
    allBrands: string;
    inStockOnly: string;
    sortLabel: string;
    sortFeatured: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    skuLabel: string;
    modelLabel: string;
    mrpLabel: string;
    priceLabel: string;
    gstIncluded: string;
    offLabel: string;
    inStock: string;
    outOfStock: string;
    addToCart: string;
    viewDetails: string;
    noProducts: string;
    verifiedSpecsTitle: string;
    warrantyTitle: string;
    legalMetrologyTitle: string;
    countryOfOrigin: string;
    netQuantity: string;
    hsnCode: string;
    sampleRecordNotice: string;
  };
  cart: {
    title: string;
    empty: string;
    continueShopping: string;
    subtotal: string;
    discount: string;
    shipping: string;
    gstBreakdown: string;
    total: string;
    proceedCheckout: string;
    remove: string;
    checkoutTitle: string;
    customerName: string;
    phone: string;
    emailOptional: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    pincode: string;
    marketingConsent: string;
    privacySummary: string;
    placeOrder: string;
    demoPaymentBanner: string;
    demoPaymentNotice: string;
    simulateSuccess: string;
    simulateFailure: string;
    simulateDuplicate: string;
    orderConfirmed: string;
    paymentFailed: string;
    paymentPending: string;
    viewOrderStatus: string;
    orderAccessNotice: string;
  };
  repairs: {
    title: string;
    subtitle: string;
    serviceTypeLabel: string;
    shopService: string;
    homeService: string;
    applianceLabel: string;
    brandLabel: string;
    modelLabel: string;
    faultLabel: string;
    faultPlaceholder: string;
    photoLabel: string;
    photoHelp: string;
    photoConsentLabel: string;
    customerNameLabel: string;
    phoneLabel: string;
    addressLabel: string;
    preferredSlotLabel: string;
    submitBooking: string;
    bookingSuccessTitle: string;
    trackingTokenLabel: string;
    saveTokenWarning: string;
    goToTracking: string;
    trackTitle: string;
    trackSubtitle: string;
    privacyGateNotice: string;
    enterTokenLabel: string;
    enterPhoneLabel: string;
    requestOtpBtn: string;
    enterOtpLabel: string;
    verifyOtpBtn: string;
    estimateTitle: string;
    partsCost: string;
    laborCost: string;
    gstCost: string;
    totalEstimate: string;
    ownerApprovedBadge: string;
    ownerPendingBadge: string;
    approveEstimateBtn: string;
    estimateApprovedMsg: string;
    statuses: Record<RepairStatus, string>;
  };
  ai: {
    title: string;
    subtitle: string;
    providerDisabledBadge: string;
    providerLiveBadge: string;
    inputPlaceholder: string;
    send: string;
    humanHandoffTitle: string;
    voiceNoticeTitle: string;
    voiceNoticeBody: string;
    voiceAllowBtn: string;
    voiceCancelBtn: string;
    voiceListening: string;
    voiceDeniedError: string;
    voiceUnsupportedError: string;
    groundedNotice: string;
    hazardousRefusalTitle: string;
  };
  video: {
    badge: string;
    characterCaption: string;
    fallbackTitle: string;
    fallbackSubtitle: string;
    textVoicePreviewBtn: string;
    reducedMotionNote: string;
    dataSaverNote: string;
    replay: string;
    dismissedNotice: string;
    unmuteHint: string;
  };
  admin: {
    title: string;
    loginTitle: string;
    setupTitle: string;
    setupNotice: string;
    email: string;
    password: string;
    bootstrapToken: string;
    totpCode: string;
    signIn: string;
    signOut: string;
    tabs: {
      products: string;
      orders: string;
      repairs: string;
      customers: string;
      videos: string;
      audit: string;
      backup: string;
    };
  };
  errors: {
    requiredField: string;
    invalidPhone: string;
    invalidPincode: string;
    photoConsentRequired: string;
    invalidFileType: string;
    fileTooLarge: string;
    unauthorized: string;
    forbidden: string;
    rateLimited: string;
    invalidOtp: string;
    otpExpired: string;
    serverError: string;
    networkError: string;
    outOfStock: string;
    paymentUnavailableProd: string;
  };
  legal: {
    title: string;
    privacy: string;
    terms: string;
    shipping: string;
    returns: string;
    warranty: string;
    repairTerms: string;
    compliance: string;
    grievance: string;
    deletionRequest: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationDictionary> = {
  "en-IN": {
    meta: {
      title: "RAMESH ELECTRONICS AND HOME APPLIANCES",
      tagline: "Trusted Home Appliances, Genuine Sales & Certified Repair Service in Ramdurg, Karnataka",
    },
    a11y: {
      skipToContent: "Skip to main content",
      mainNav: "Primary navigation",
      languageSwitcher: "Select display language",
      openCart: "Open shopping cart",
      openMenu: "Open navigation menu",
      closeMenu: "Close navigation menu",
      closeDialog: "Close dialog",
      searchProducts: "Search products by name, SKU, model, or brand",
      videoPlayerRegion: "Product presenter video player",
      playVideo: "Play presenter video",
      pauseVideo: "Pause presenter video",
      muteVideo: "Mute presenter video",
      unmuteVideo: "Unmute presenter video",
      replayVideo: "Replay presenter video",
      dismissVideo: "Dismiss presenter video for this session",
      seekVideo: "Seek presenter video timeline",
      openAssistant: "Open grounded product and service assistant",
      closeAssistant: "Close assistant",
      startVoiceInput: "Start voice input",
      stopVoiceInput: "Stop voice input",
      readAloud: "Read preview aloud",
      stopReading: "Stop reading aloud",
    },
    banners: {
      sandboxMode:
        "SANDBOX MODE ACTIVE: Demo payments, sample catalogue records, and local storage are active until owner credentials and merchant approval are configured.",
      ownerVerifyNotice:
        "Owner Verification Required Before Publication: Verify phone (+91 9901041816), address (Ramdurg, Karnataka 591123), GSTIN, pricing, and shop photos.",
      legalReviewNotice:
        "Draft Policy — Owner & qualified Indian legal counsel review required prior to public commercial launch.",
    },
    nav: {
      home: "Home",
      catalogue: "Catalogue",
      repairs: "Book Repair",
      trackRepair: "Track Repair",
      about: "About",
      contact: "Contact",
      cart: "Cart",
      admin: "Admin",
      legal: "Legal & Policies",
    },
    home: {
      heroEyebrow: "Ramdurg, Karnataka 591123",
      heroTitle: "RAMESH ELECTRONICS AND HOME APPLIANCES",
      heroSubtitle:
        "Genuine home appliances with verified model specifications, transparent GST billing, and reliable in-shop or doorstep repair service.",
      shopCatalogueCta: "Browse Appliances",
      bookRepairCta: "Book Repair Service",
      callStoreCta: "Call +91 9901041816",
      whatsappCta: "WhatsApp Store",
      featuredTitle: "Featured Home Appliances",
      featuredSubtitle: "Actual SKUs, transparent MRP & selling prices, and verified specifications.",
      viewAllProducts: "View Full Catalogue",
      repairHighlightsTitle: "Certified Multi-Appliance Repair",
      repairHighlightsDesc:
        "TV, Washing Machine, Refrigerator, AC, Microwave, PCB / Circuit Boards & Other Appliances — In-Shop Drop-off or Home Visit with transparent owner-approved estimates.",
      shopGalleryTitle: "Verified Store Photos & Videos",
      shopGalleryPending:
        "No owner-verified store photos or videos have been uploaded yet. Upload authentic showroom media in the Admin portal before launch.",
      trustGenuine: "Actual SKUs & Verified Specs",
      trustTransparent: "GST Breakdown & Signed Webhooks",
      trustLocalService: "Shop & Home Service in Ramdurg",
      trustPrivacy: "Private OTP-Protected Repair Tracking",
    },
    about: {
      title: "About RAMESH ELECTRONICS AND HOME APPLIANCES",
      intro:
        "Serving households across Ramdurg, Karnataka (591123) and surrounding areas with quality consumer electronics, home appliances, and dependable technical repair support.",
      missionTitle: "Our Commitment",
      missionBody:
        "We believe in honest specifications, clear GST-compliant pricing, manufacturer-backed warranties, and safe, transparent repair estimates approved before work begins.",
      servicesTitle: "What We Offer",
      servicesList: [
        "Sales of TVs, Washing Machines, Refrigerators, Air Conditioners, Microwaves, and Home Appliances",
        "In-shop bench repair and doorstep technician visits across Ramdurg & nearby areas",
        "Component-level PCB / inverter board diagnostics performed strictly by trained technicians",
        "Private, consent-first customer service with multilingual support in English, Hindi, and Kannada",
      ],
      verifyChecklistTitle: "Pre-Publication Owner Verification",
      verifyChecklistBody:
        "Before live commercial deployment, the store owner must confirm business registration, GSTIN, exact shop address, operating hours, contact phone (+91 9901041816), and upload authentic store photographs.",
    },
    contact: {
      title: "Contact RAMESH ELECTRONICS AND HOME APPLIANCES",
      subtitle: "Reach our showroom or service desk by phone, WhatsApp, or visit us in Ramdurg.",
      phoneLabel: "Phone",
      whatsappLabel: "WhatsApp",
      addressLabel: "Store Address",
      hoursLabel: "Service Hours (Owner to Verify)",
      hoursValue: "Mon–Sat: 9:30 AM – 8:30 PM | Sun: By Appointment",
      mapTitle: "Location Map — Ramdurg, Karnataka 591123",
      openInMaps: "Open in Google Maps",
      verifyReminder:
        "Important: Phone number (+91 9901041816) and address (Ramdurg, Karnataka 591123) must be verified by the owner before public launch.",
      mediaSectionTitle: "Verified Store Photos & Walkthrough Videos",
      mediaPendingNotice:
        "Authentic showroom photos/videos will appear here once uploaded and verified by the store owner. Stock placeholder photos are intentionally not used.",
    },
    catalogue: {
      title: "Appliance Catalogue",
      searchPlaceholder: "Search by model, SKU, brand, or appliance...",
      allCategories: "All Categories",
      allBrands: "All Brands",
      inStockOnly: "In stock only",
      sortLabel: "Sort by",
      sortFeatured: "Featured",
      sortPriceAsc: "Price: Low to High",
      sortPriceDesc: "Price: High to Low",
      skuLabel: "SKU",
      modelLabel: "Model",
      mrpLabel: "MRP",
      priceLabel: "Selling Price",
      gstIncluded: "Incl. of all taxes (GST)",
      offLabel: "OFF",
      inStock: "In Stock",
      outOfStock: "Out of Stock",
      addToCart: "Add to Cart",
      viewDetails: "View Specifications",
      noProducts: "No matching appliances found.",
      verifiedSpecsTitle: "Verified Specifications",
      warrantyTitle: "Warranty Disclosure",
      legalMetrologyTitle: "Legal Metrology & GST Disclosures",
      countryOfOrigin: "Country of Origin",
      netQuantity: "Net Quantity / Box Contents",
      hsnCode: "HSN Code",
      sampleRecordNotice: "Sandbox sample record — verify MRP, selling price, stock & imagery before live publication.",
    },
    cart: {
      title: "Shopping Cart",
      empty: "Your cart is currently empty.",
      continueShopping: "Browse Catalogue",
      subtotal: "Subtotal (Incl. GST)",
      discount: "Savings on MRP",
      shipping: "Shipping & Delivery",
      gstBreakdown: "Included GST Breakdown",
      total: "Grand Total",
      proceedCheckout: "Proceed to Checkout",
      remove: "Remove",
      checkoutTitle: "Secure Checkout",
      customerName: "Full Name",
      phone: "Mobile Number (+91)",
      emailOptional: "Email (Optional, for invoice)",
      addressLine1: "House / Street / Area",
      addressLine2: "Landmark (Optional)",
      city: "City / Town",
      state: "State",
      pincode: "PIN Code (6 digits)",
      marketingConsent: "Optional: Send me store offers and seasonal updates (you may opt out anytime).",
      privacySummary:
        "We collect only the minimum details needed to fulfill your order and comply with GST invoicing. We never store card details or UPI PINs.",
      placeOrder: "Create Order & Continue to Payment",
      demoPaymentBanner: "DEMO / SANDBOX PAYMENT MODE — NOT A REAL CHARGE",
      demoPaymentNotice:
        "Live Razorpay merchant credentials are not yet configured. Use the signed webhook simulator below to test verified payment success, failure, and duplicate webhook idempotency. No fake payment success is triggered without server-side HMAC-SHA256 webhook verification.",
      simulateSuccess: "Trigger Signed Payment Success Webhook",
      simulateFailure: "Trigger Signed Payment Failure Webhook",
      simulateDuplicate: "Replay Duplicate Success Webhook (Idempotency Test)",
      orderConfirmed: "Payment verified via signed webhook! Order confirmed.",
      paymentFailed: "Payment failed (verified via webhook). No stock was deducted.",
      paymentPending: "Awaiting verified payment gateway confirmation.",
      viewOrderStatus: "View Order Receipt",
      orderAccessNotice: "Order records are private and require your signed access link, OTP, or admin login.",
    },
    repairs: {
      title: "Book Appliance Repair Service",
      subtitle: "TV, Washing Machine, Refrigerator, AC, Microwave, PCB & Other Appliances — In-Shop or Home Visit.",
      serviceTypeLabel: "Service Type",
      shopService: "In-Shop Drop-off (Ramdurg)",
      homeService: "Home Visit Technician",
      applianceLabel: "Appliance Category",
      brandLabel: "Brand",
      modelLabel: "Model Number",
      faultLabel: "Fault / Complaint Description",
      faultPlaceholder: "Describe the issue (e.g., no cooling, display lines, spin error code)...",
      photoLabel: "Optional Fault Photo (JPEG, PNG, WebP — max 5 MB)",
      photoHelp: "Photos are stored privately for technician diagnosis only and never shown publicly.",
      photoConsentLabel:
        "I consent to uploading this photo for appliance fault diagnosis by RAMESH ELECTRONICS AND HOME APPLIANCES.",
      customerNameLabel: "Customer Full Name",
      phoneLabel: "Mobile Number (+91)",
      addressLabel: "Service Address (Required for Home Visit)",
      preferredSlotLabel: "Preferred Date / Time Slot",
      submitBooking: "Submit Repair Request",
      bookingSuccessTitle: "Repair Request Registered",
      trackingTokenLabel: "Your Private Tracking Token",
      saveTokenWarning:
        "Save this random token securely. To protect your privacy, checking status requires BOTH this token and OTP verification on your registered mobile number.",
      goToTracking: "Go to Private Repair Tracking",
      trackTitle: "Private Repair Status Tracking",
      trackSubtitle: "Protected by random tracking token + mobile OTP verification.",
      privacyGateNotice:
        "Customer details, fault photos, and estimates are never publicly accessible. Enter your tracking token and registered mobile number to receive a one-time verification code.",
      enterTokenLabel: "Tracking Token (e.g. REHA-XXXX-...)",
      enterPhoneLabel: "Registered Mobile Number",
      requestOtpBtn: "Send Verification OTP",
      enterOtpLabel: "Enter 6-digit OTP",
      verifyOtpBtn: "Verify & View Repair Record",
      estimateTitle: "Service Estimate & Approval",
      partsCost: "Spare Parts",
      laborCost: "Service / Labor",
      gstCost: "GST (18%)",
      totalEstimate: "Estimated Total",
      ownerApprovedBadge: "Owner-Approved Estimate",
      ownerPendingBadge: "Awaiting Owner Verification",
      approveEstimateBtn: "Approve Estimate & Proceed with Repair",
      estimateApprovedMsg: "Estimate approved! Our technician will proceed with the repair.",
      statuses: {
        requested: "Requested",
        accepted: "Accepted",
        scheduled: "Scheduled",
        diagnosis: "Diagnosis",
        estimate_approved: "Estimate Approved",
        repairing: "Repairing",
        completed: "Completed",
        cancelled: "Cancelled",
      },
    },
    ai: {
      title: "Store & Service Assistant",
      subtitle: "Grounded strictly in verified product & repair records (EN / HI / KN)",
      providerDisabledBadge: "External LLM Disabled — Grounded Catalog Lookup Active",
      providerLiveBadge: "Server AI Provider Connected (Grounded)",
      inputPlaceholder: "Ask about verified specs, stock, prices, or repair booking...",
      send: "Send",
      humanHandoffTitle: "Need a real technician or store staff?",
      voiceNoticeTitle: "Voice Input Privacy & Permission Notice",
      voiceNoticeBody:
        "Voice input uses your browser's speech recognition to convert speech to text in English, Hindi, or Kannada. Audio is not recorded or stored by our servers. You can deny permission or switch to typing anytime.",
      voiceAllowBtn: "Allow & Start Listening",
      voiceCancelBtn: "Use Text Instead",
      voiceListening: "Listening... speak now",
      voiceDeniedError:
        "Microphone permission was denied. Text chat remains fully available, or call +91 9901041816.",
      voiceUnsupportedError:
        "Browser speech recognition is unavailable on this device. Please type your question below.",
      groundedNotice:
        "Answers use only approved store records. We never guess unverified specs, warranty, or electrical repairs.",
      hazardousRefusalTitle: "Electrical Safety Notice — Professional Service Required",
    },
    video: {
      badge: "Product Presenter",
      characterCaption: "Authorized Presenter (Royal Blue Sari with Yellow Border)",
      fallbackTitle: "Video Clip Not Yet Published",
      fallbackSubtitle:
        "No approved MP4 clip is published for this SKU and language yet. We do not simulate video with CSS animations.",
      textVoicePreviewBtn: "Text & Voice Preview",
      reducedMotionNote: "Reduced motion enabled — autoplay paused.",
      dataSaverNote: "Data Saver enabled — click play to load video.",
      replay: "Replay",
      dismissedNotice: "Presenter dismissed for this session.",
      unmuteHint: "Muted by default — click Unmute for audio.",
    },
    admin: {
      title: "Admin Operations Console",
      loginTitle: "Owner / Staff Sign In",
      setupTitle: "Initial Owner Account Setup",
      setupNotice:
        "No default admin password exists. Provide the server's one-time ADMIN_BOOTSTRAP_TOKEN to register the owner account.",
      email: "Email Address",
      password: "Strong Password (min 10 characters)",
      bootstrapToken: "One-Time Bootstrap Token",
      totpCode: "6-Digit Authenticator Code (MFA)",
      signIn: "Sign In",
      signOut: "Sign Out",
      tabs: {
        products: "Products",
        orders: "Orders",
        repairs: "Repairs",
        customers: "Customers",
        videos: "Video Presenter",
        audit: "Audit Logs",
        backup: "Backup & Export",
      },
    },
    errors: {
      requiredField: "Please fill in all required fields.",
      invalidPhone: "Enter a valid 10-digit Indian mobile number.",
      invalidPincode: "Enter a valid 6-digit Indian PIN code.",
      photoConsentRequired: "You must check the photo consent box before uploading an image.",
      invalidFileType: "Unsupported or invalid file format. Upload a genuine JPEG, PNG, or WebP file.",
      fileTooLarge: "File exceeds the maximum allowed size limit.",
      unauthorized: "Authentication required. Please sign in or verify with OTP.",
      forbidden: "You do not have permission to access this resource.",
      rateLimited: "Too many requests. Please wait a moment and try again.",
      invalidOtp: "Incorrect verification code. Please check and try again.",
      otpExpired: "Verification code expired. Please request a new OTP.",
      serverError: "An unexpected server error occurred. Please try again or contact the store.",
      networkError: "Unable to reach the server. Check your internet connection.",
      outOfStock: "Requested quantity exceeds available stock.",
      paymentUnavailableProd:
        "Online payment gateway credentials are not yet configured for production. Please contact the store.",
    },
    legal: {
      title: "Legal, Compliance & Store Policies",
      privacy: "Privacy Policy (DPDP Act)",
      terms: "Terms of Service",
      shipping: "Shipping & Delivery",
      returns: "Returns, Refunds & Cancellation",
      warranty: "Warranty Policy",
      repairTerms: "Repair Service Terms",
      compliance: "Indian E-Commerce, GST & Legal Metrology",
      grievance: "Grievance Redressal",
      deletionRequest: "Data Deletion Request",
    },
  },

  "hi-IN": {
    meta: {
      title: "RAMESH ELECTRONICS AND HOME APPLIANCES",
      tagline: "रामदुर्ग, कर्नाटक में विश्वसनीय होम अप्लायंसेज, असली बिक्री और प्रमाणित रिपेयर सेवा",
    },
    a11y: {
      skipToContent: "मुख्य सामग्री पर जाएं",
      mainNav: "मुख्य नेविगेशन",
      languageSwitcher: "प्रदर्शन भाषा चुनें",
      openCart: "शॉपिंग कार्ट खोलें",
      openMenu: "नेविगेशन मेनू खोलें",
      closeMenu: "नेविगेशन मेनू बंद करें",
      closeDialog: "संवाद बंद करें",
      searchProducts: "नाम, SKU, मॉडल या ब्रांड से उत्पाद खोजें",
      videoPlayerRegion: "उत्पाद प्रस्तोता वीडियो प्लेयर",
      playVideo: "वीडियो चलाएं",
      pauseVideo: "वीडियो रोकें",
      muteVideo: "आवाज़ बंद करें",
      unmuteVideo: "आवाज़ चालू करें",
      replayVideo: "वीडियो फिर से चलाएं",
      dismissVideo: "इस सत्र के लिए वीडियो प्लेयर बंद करें",
      seekVideo: "वीडियो समयरेखा बदलें",
      openAssistant: "स्टोर और सेवा सहायक खोलें",
      closeAssistant: "सहायक बंद करें",
      startVoiceInput: "वॉइस इनपुट शुरू करें",
      stopVoiceInput: "वॉइस इनपुट बंद करें",
      readAloud: "पूर्वावलोकन सुनें",
      stopReading: "पढ़ना बंद करें",
    },
    banners: {
      sandboxMode:
        "सैंडबॉक्स मोड सक्रिय: मालिक क्रेडेंशियल और मर्चेंट स्वीकृति मिलने तक डेमो भुगतान और नमूना डेटा सक्रिय है।",
      ownerVerifyNotice:
        "प्रकाशन से पहले मालिक सत्यापन आवश्यक: फ़ोन (+91 9901041816), पता (रामदुर्ग, कर्नाटक 591123), GSTIN, कीमतें और दुकान के फ़ोटो सत्यापित करें।",
      legalReviewNotice:
        "प्रारूप नीति — सार्वजनिक लॉन्च से पहले मालिक और योग्य भारतीय कानूनी सलाहकार की समीक्षा आवश्यक है।",
    },
    nav: {
      home: "होम",
      catalogue: "उत्पाद सूची",
      repairs: "रिपेयर बुक करें",
      trackRepair: "रिपेयर ट्रैक करें",
      about: "हमारे बारे में",
      contact: "संपर्क करें",
      cart: "कार्ट",
      admin: "एडमिन",
      legal: "कानूनी और नीतियां",
    },
    home: {
      heroEyebrow: "रामदुर्ग, कर्नाटक 591123",
      heroTitle: "RAMESH ELECTRONICS AND HOME APPLIANCES",
      heroSubtitle:
        "सत्यापित मॉडल विवरण, पारदर्शी GST बिलिंग और भरोसेमंद दुकान या होम रिपेयर सेवा के साथ असली होम अप्लायंसेज।",
      shopCatalogueCta: "उत्पाद देखें",
      bookRepairCta: "रिपेयर सेवा बुक करें",
      callStoreCta: "कॉल करें +91 9901041816",
      whatsappCta: "व्हाट्सएप स्टोर",
      featuredTitle: "प्रमुख होम अप्लायंसेज",
      featuredSubtitle: "असली SKU, पारदर्शी MRP व बिक्री मूल्य और सत्यापित विनिर्देश।",
      viewAllProducts: "पूरी सूची देखें",
      repairHighlightsTitle: "प्रमाणित मल्टी-अप्लायंस रिपेयर",
      repairHighlightsDesc:
        "टीवी, वॉशिंग मशीन, रेफ्रिजरेटर, एसी, माइक्रोवेव, PCB / सर्किट बोर्ड और अन्य उपकरण — पारदर्शी अनुमान स्वीकृति के साथ दुकान या घर पर सेवा।",
      shopGalleryTitle: "सत्यापित दुकान फ़ोटो और वीडियो",
      shopGalleryPending:
        "अभी तक कोई मालिक-सत्यापित दुकान फ़ोटो या वीडियो अपलोड नहीं किया गया है। लॉन्च से पहले एडमिन पोर्टल में असली मीडिया अपलोड करें।",
      trustGenuine: "असली SKU और सत्यापित विनिर्देश",
      trustTransparent: "GST विवरण और हस्ताक्षरित वेबहुक",
      trustLocalService: "रामदुर्ग में दुकान और होम सेवा",
      trustPrivacy: "निजी OTP-सुरक्षित रिपेयर ट्रैकिंग",
    },
    about: {
      title: "RAMESH ELECTRONICS AND HOME APPLIANCES के बारे में",
      intro:
        "रामदुर्ग, कर्नाटक (591123) और आसपास के क्षेत्रों में गुणवत्तापूर्ण इलेक्ट्रॉनिक्स, होम अप्लायंसेज और भरोसेमंद तकनीकी रिपेयर सेवा प्रदान करना।",
      missionTitle: "हमारी प्रतिबद्धता",
      missionBody:
        "हम ईमानदार विनिर्देशों, स्पष्ट GST-अनुरूप कीमतों, निर्माता वारंटी और काम शुरू होने से पहले स्वीकृत पारदर्शी रिपेयर अनुमान में विश्वास करते हैं।",
      servicesTitle: "हमारी सेवाएं",
      servicesList: [
        "टीवी, वॉशिंग मशीन, रेफ्रिजरेटर, एयर कंडीशनर, माइक्रोवेव और होम अप्लायंसेज की बिक्री",
        "रामदुर्ग और आसपास के क्षेत्रों में दुकान पर और घर आकर तकनीशियन सेवा",
        "केवल प्रशिक्षित तकनीशियनों द्वारा PCB / इन्वर्टर बोर्ड की सुरक्षित जांच",
        "अंग्रेज़ी, हिंदी और कन्नड़ में गोपनीयता-केंद्रित ग्राहक सहायता",
      ],
      verifyChecklistTitle: "प्रकाशन-पूर्व मालिक सत्यापन",
      verifyChecklistBody:
        "लाइव लॉन्च से पहले दुकान के मालिक को व्यवसाय पंजीकरण, GSTIN, सटीक पता, समय, फ़ोन नंबर (+91 9901041816) और असली फ़ोटो की पुष्टि करनी होगी।",
    },
    contact: {
      title: "RAMESH ELECTRONICS AND HOME APPLIANCES से संपर्क करें",
      subtitle: "फ़ोन, व्हाट्सएप या रामदुर्ग स्थित हमारे शोरूम पर संपर्क करें।",
      phoneLabel: "फ़ोन",
      whatsappLabel: "व्हाट्सएप",
      addressLabel: "दुकान का पता",
      hoursLabel: "सेवा समय (मालिक द्वारा सत्यापन शेष)",
      hoursValue: "सोम–शनि: सुबह 9:30 – रात 8:30 | रवि: अपॉइंटमेंट द्वारा",
      mapTitle: "स्थान मानचित्र — रामदुर्ग, कर्नाटक 591123",
      openInMaps: "गूगल मैप्स में खोलें",
      verifyReminder:
        "महत्वपूर्ण: सार्वजनिक प्रकाशन से पहले फ़ोन (+91 9901041816) और पता (रामदुर्ग, कर्नाटक 591123) मालिक द्वारा सत्यापित किया जाना चाहिए।",
      mediaSectionTitle: "सत्यापित शोरूम फ़ोटो और वीडियो",
      mediaPendingNotice:
        "मालिक द्वारा अपलोड और सत्यापित किए जाने पर असली दुकान के फ़ोटो/वीडियो यहाँ दिखाई देंगे।",
    },
    catalogue: {
      title: "अप्लायंस कैटलॉग",
      searchPlaceholder: "मॉडल, SKU, ब्रांड या उपकरण खोजें...",
      allCategories: "सभी श्रेणियाँ",
      allBrands: "सभी ब्रांड",
      inStockOnly: "केवल स्टॉक में उपलब्ध",
      sortLabel: "क्रमबद्ध करें",
      sortFeatured: "विशेष",
      sortPriceAsc: "कीमत: कम से अधिक",
      sortPriceDesc: "कीमत: अधिक से कम",
      skuLabel: "SKU",
      modelLabel: "मॉडल",
      mrpLabel: "MRP",
      priceLabel: "बिक्री मूल्य",
      gstIncluded: "सभी कर (GST) शामिल",
      offLabel: "छूट",
      inStock: "स्टॉक में",
      outOfStock: "स्टॉक समाप्त",
      addToCart: "कार्ट में जोड़ें",
      viewDetails: "विवरण देखें",
      noProducts: "कोई मेल खाता उपकरण नहीं मिला।",
      verifiedSpecsTitle: "सत्यापित विनिर्देश",
      warrantyTitle: "वारंटी जानकारी",
      legalMetrologyTitle: "लीगल मेट्रोलॉजी और GST जानकारी",
      countryOfOrigin: "उत्पत्ति का देश",
      netQuantity: "शुद्ध मात्रा / बॉक्स सामग्री",
      hsnCode: "HSN कोड",
      sampleRecordNotice: "सैंडबॉक्स नमूना रिकॉर्ड — लाइव बिक्री से पहले MRP, मूल्य और स्टॉक सत्यापित करें।",
    },
    cart: {
      title: "शॉपिंग कार्ट",
      empty: "आपका कार्ट अभी खाली है।",
      continueShopping: "कैटलॉग देखें",
      subtotal: "उप-योग (GST सहित)",
      discount: "MRP पर बचत",
      shipping: "शिपिंग और डिलीवरी",
      gstBreakdown: "शामिल GST विवरण",
      total: "कुल देय राशि",
      proceedCheckout: "चेकआउट पर जाएं",
      remove: "हटाएं",
      checkoutTitle: "सुरक्षित चेकआउट",
      customerName: "पूरा नाम",
      phone: "मोबाइल नंबर (+91)",
      emailOptional: "ईमेल (वैकल्पिक, बिल के लिए)",
      addressLine1: "मकान / गली / क्षेत्र",
      addressLine2: "लैंडमार्क (वैकल्पिक)",
      city: "शहर / कस्बा",
      state: "राज्य",
      pincode: "पिन कोड (6 अंक)",
      marketingConsent: "वैकल्पिक: मुझे स्टोर ऑफ़र और अपडेट भेजें (आप कभी भी बंद कर सकते हैं)।",
      privacySummary:
        "हम केवल ऑर्डर पूरा करने और GST बिलिंग के लिए न्यूनतम जानकारी एकत्र करते हैं। हम कभी भी कार्ड नंबर या UPI PIN संग्रहीत नहीं करते।",
      placeOrder: "ऑर्डर बनाएं और भुगतान पर जाएं",
      demoPaymentBanner: "डेमो / सैंडबॉक्स भुगतान मोड — वास्तविक शुल्क नहीं",
      demoPaymentNotice:
        "लाइव रेज़रपे मर्चेंट क्रेडेंशियल अभी कॉन्फ़िगर नहीं हैं। सर्वर-साइड HMAC-SHA256 वेबहुक सत्यापन का परीक्षण करने के लिए नीचे सिम्युलेटर का उपयोग करें।",
      simulateSuccess: "हस्ताक्षरित सफल भुगतान वेबहुक भेजें",
      simulateFailure: "हस्ताक्षरित विफल भुगतान वेबहुक भेजें",
      simulateDuplicate: "डुप्लिकेट वेबहुक दोबारा भेजें (इडेम्पोटेंसी टेस्ट)",
      orderConfirmed: "हस्ताक्षरित वेबहुक से भुगतान सत्यापित! ऑर्डर की पुष्टि हो गई।",
      paymentFailed: "भुगतान विफल (वेबहुक से सत्यापित)। कोई स्टॉक नहीं काटा गया।",
      paymentPending: "भुगतान गेटवे की सत्यापित पुष्टि की प्रतीक्षा है।",
      viewOrderStatus: "ऑर्डर रसीद देखें",
      orderAccessNotice: "ऑर्डर रिकॉर्ड निजी हैं और इन्हें देखने के लिए सत्यापित लिंक, OTP या एडमिन लॉगिन आवश्यक है।",
    },
    repairs: {
      title: "अप्लायंस रिपेयर सेवा बुक करें",
      subtitle: "टीवी, वॉशिंग मशीन, रेफ्रिजरेटर, एसी, माइक्रोवेव, PCB और अन्य उपकरण — दुकान या घर पर सेवा।",
      serviceTypeLabel: "सेवा का प्रकार",
      shopService: "दुकान पर जमा करें (रामदुर्ग)",
      homeService: "होम विजिट तकनीशियन",
      applianceLabel: "उपकरण श्रेणी",
      brandLabel: "ब्रांड",
      modelLabel: "मॉडल नंबर",
      faultLabel: "समस्या / शिकायत का विवरण",
      faultPlaceholder: "समस्या लिखें (जैसे: कूलिंग नहीं हो रही, स्क्रीन लाइन, स्पिन एरर)...",
      photoLabel: "वैकल्पिक समस्या फ़ोटो (JPEG, PNG, WebP — अधिकतम 5 MB)",
      photoHelp: "फ़ोटो केवल तकनीशियन जांच के लिए निजी रूप से सुरक्षित रखे जाते हैं।",
      photoConsentLabel:
        "मैं RAMESH ELECTRONICS AND HOME APPLIANCES द्वारा रिपेयर जांच के लिए यह फ़ोटो अपलोड करने की सहमति देता/देती हूँ।",
      customerNameLabel: "ग्राहक का पूरा नाम",
      phoneLabel: "मोबाइल नंबर (+91)",
      addressLabel: "सेवा पता (होम विजिट के लिए आवश्यक)",
      preferredSlotLabel: "पसंदीदा दिनांक / समय",
      submitBooking: "रिपेयर अनुरोध सबमिट करें",
      bookingSuccessTitle: "रिपेयर अनुरोध दर्ज हो गया",
      trackingTokenLabel: "आपका निजी ट्रैकिंग टोकन",
      saveTokenWarning:
        "इस टोकन को सुरक्षित रखें। आपकी गोपनीयता के लिए स्थिति देखने हेतु यह टोकन और पंजीकृत मोबाइल पर OTP दोनों आवश्यक हैं।",
      goToTracking: "निजी रिपेयर ट्रैकिंग पर जाएं",
      trackTitle: "निजी रिपेयर स्थिति ट्रैकिंग",
      trackSubtitle: "रैंडम ट्रैकिंग टोकन + मोबाइल OTP सत्यापन द्वारा सुरक्षित।",
      privacyGateNotice:
        "ग्राहक विवरण, फ़ोटो और अनुमान कभी भी सार्वजनिक नहीं होते। OTP प्राप्त करने के लिए अपना टोकन और मोबाइल नंबर दर्ज करें।",
      enterTokenLabel: "ट्रैकिंग टोकन (उदा. REHA-XXXX-...)",
      enterPhoneLabel: "पंजीकृत मोबाइल नंबर",
      requestOtpBtn: "सत्यापन OTP भेजें",
      enterOtpLabel: "6-अंकीय OTP दर्ज करें",
      verifyOtpBtn: "सत्यापित करें और रिकॉर्ड देखें",
      estimateTitle: "सेवा अनुमान और स्वीकृति",
      partsCost: "स्पेयर पार्ट्स",
      laborCost: "सेवा / लेबर शुल्क",
      gstCost: "GST (18%)",
      totalEstimate: "कुल अनुमानित राशि",
      ownerApprovedBadge: "मालिक द्वारा स्वीकृत अनुमान",
      ownerPendingBadge: "मालिक सत्यापन लंबित",
      approveEstimateBtn: "अनुमान स्वीकार करें और रिपेयर शुरू करें",
      estimateApprovedMsg: "अनुमान स्वीकृत! हमारे तकनीशियन रिपेयर आगे बढ़ाएंगे।",
      statuses: {
        requested: "अनुरोधित",
        accepted: "स्वीकृत",
        scheduled: "निर्धारित",
        diagnosis: "जांच जारी",
        estimate_approved: "अनुमान स्वीकृत",
        repairing: "रिपेयर जारी",
        completed: "पूर्ण",
        cancelled: "रद्द",
      },
    },
    ai: {
      title: "स्टोर और सेवा सहायक",
      subtitle: "केवल सत्यापित उत्पाद और सेवा रिकॉर्ड पर आधारित (EN / HI / KN)",
      providerDisabledBadge: "बाहरी LLM निष्क्रिय — सत्यापित कैटलॉग खोज सक्रिय",
      providerLiveBadge: "सर्वर AI प्रदाता कनेक्टेड (सत्यापित)",
      inputPlaceholder: "सत्यापित विनिर्देश, स्टॉक, कीमत या रिपेयर के बारे में पूछें...",
      send: "भेजें",
      humanHandoffTitle: "क्या आपको तकनीशियन या स्टोर स्टाफ से बात करनी है?",
      voiceNoticeTitle: "वॉइस इनपुट गोपनीयता और अनुमति सूचना",
      voiceNoticeBody:
        "वॉइस इनपुट हिंदी, अंग्रेज़ी या कन्नड़ बोलने को टेक्स्ट में बदलने के लिए ब्राउज़र स्पीच सेवा का उपयोग करता है। हमारा सर्वर ऑडियो रिकॉर्ड नहीं करता। आप अनुमति अस्वीकार कर सकते हैं।",
      voiceAllowBtn: "अनुमति दें और बोलें",
      voiceCancelBtn: "टेक्स्ट उपयोग करें",
      voiceListening: "सुन रहे हैं... अब बोलें",
      voiceDeniedError:
        "माइक्रोफ़ोन अनुमति अस्वीकार की गई। टेक्स्ट चैट पूरी तरह उपलब्ध है, या +91 9901041816 पर कॉल करें।",
      voiceUnsupportedError: "इस डिवाइस पर ब्राउज़र वॉइस इनपुट उपलब्ध नहीं है। कृपया नीचे टाइप करें।",
      groundedNotice:
        "उत्तर केवल स्वीकृत स्टोर रिकॉर्ड पर आधारित हैं। हम कभी भी असत्यापित विनिर्देश या खतरनाक इलेक्ट्रिकल रिपेयर की सलाह नहीं देते।",
      hazardousRefusalTitle: "विद्युत सुरक्षा चेतावनी — प्रमाणित तकनीशियन आवश्यक",
    },
    video: {
      badge: "उत्पाद प्रस्तोता",
      characterCaption: "अधिकृत प्रस्तोता (पीले बॉर्डर वाली रॉयल ब्लू साड़ी)",
      fallbackTitle: "वीडियो क्लिप अभी प्रकाशित नहीं है",
      fallbackSubtitle:
        "इस SKU और भाषा के लिए अभी कोई स्वीकृत MP4 क्लिप प्रकाशित नहीं है। हम CSS एनीमेशन को वीडियो के रूप में नहीं दिखाते।",
      textVoicePreviewBtn: "टेक्स्ट और वॉइस पूर्वावलोकन",
      reducedMotionNote: "रिड्यूस्ड मोशन सक्रिय — ऑटोप्ले रुका हुआ है।",
      dataSaverNote: "डेटा सेवर सक्रिय — वीडियो लोड करने के लिए प्ले दबाएं।",
      replay: "फिर से चलाएं",
      dismissedNotice: "इस सत्र के लिए प्रस्तोता बंद किया गया।",
      unmuteHint: "डिफ़ॉल्ट रूप से म्यूट — ऑडियो के लिए अनम्यूट दबाएं।",
    },
    admin: {
      title: "एडमिन संचालन कंसोल",
      loginTitle: "मालिक / स्टाफ लॉगिन",
      setupTitle: "प्रारंभिक मालिक खाता सेटअप",
      setupNotice:
        "कोई डिफ़ॉल्ट एडमिन पासवर्ड नहीं है। मालिक खाता बनाने के लिए सर्वर का ADMIN_BOOTSTRAP_TOKEN दर्ज करें।",
      email: "ईमेल पता",
      password: "मजबूत पासवर्ड (कम से कम 10 अक्षर)",
      bootstrapToken: "वन-टाइम बूटस्ट्रैप टोकन",
      totpCode: "6-अंकीय ऑथेंटिकेटर कोड (MFA)",
      signIn: "साइन इन करें",
      signOut: "साइन आउट करें",
      tabs: {
        products: "उत्पाद",
        orders: "ऑर्डर",
        repairs: "रिपेयर",
        customers: "ग्राहक",
        videos: "वीडियो प्रस्तोता",
        audit: "ऑडिट लॉग",
        backup: "बैकअप और निर्यात",
      },
    },
    errors: {
      requiredField: "कृपया सभी आवश्यक फ़ील्ड भरें।",
      invalidPhone: "कृपया मान्य 10-अंकीय भारतीय मोबाइल नंबर दर्ज करें।",
      invalidPincode: "कृपया मान्य 6-अंकीय पिन कोड दर्ज करें।",
      photoConsentRequired: "फ़ोटो अपलोड करने से पहले सहमति बॉक्स चुनना अनिवार्य है।",
      invalidFileType: "अमान्य फ़ाइल प्रारूप। केवल असली JPEG, PNG या WebP फ़ाइल अपलोड करें।",
      fileTooLarge: "फ़ाइल अनुमत अधिकतम आकार से बड़ी है।",
      unauthorized: "प्रमाणीकरण आवश्यक है। कृपया लॉगिन या OTP सत्यापन करें।",
      forbidden: "आपको इस संसाधन तक पहुँचने की अनुमति नहीं है।",
      rateLimited: "बहुत अधिक अनुरोध। कृपया थोड़ी देर प्रतीक्षा करें।",
      invalidOtp: "गलत सत्यापन कोड। कृपया जांच कर पुनः प्रयास करें।",
      otpExpired: "OTP समाप्त हो गया है। कृपया नया कोड मांगें।",
      serverError: "सर्वर त्रुटि हुई। कृपया पुनः प्रयास करें या स्टोर से संपर्क करें।",
      networkError: "सर्वर से कनेक्शन नहीं हो सका। अपना इंटरनेट जांचें।",
      outOfStock: "मांगी गई मात्रा उपलब्ध स्टॉक से अधिक है।",
      paymentUnavailableProd:
        "प्रोडक्शन के लिए ऑनलाइन भुगतान गेटवे क्रेडेंशियल अभी कॉन्फ़िगर नहीं हैं। कृपया स्टोर से संपर्क करें।",
    },
    legal: {
      title: "कानूनी, अनुपालन और स्टोर नीतियां",
      privacy: "गोपनीयता नीति (DPDP अधिनियम)",
      terms: "सेवा की शर्तें",
      shipping: "शिपिंग और डिलीवरी",
      returns: "रिटर्न, रिफंड और रद्दीकरण",
      warranty: "वारंटी नीति",
      repairTerms: "रिपेयर सेवा शर्तें",
      compliance: "भारतीय ई-कॉमर्स, GST और लीगल मेट्रोलॉजी",
      grievance: "शिकायत निवारण",
      deletionRequest: "डेटा विलोपन अनुरोध",
    },
  },

  "kn-IN": {
    meta: {
      title: "RAMESH ELECTRONICS AND HOME APPLIANCES",
      tagline: "ರಾಮದುರ್ಗ, ಕರ್ನಾಟಕದಲ್ಲಿ ವಿಶ್ವಾಸಾರ್ಹ ಗೃಹೋಪಯೋಗಿ ಉಪಕರಣಗಳು, ನೈಜ ಮಾರಾಟ ಮತ್ತು ಪ್ರಮಾಣೀಕೃತ ದುರಸ್ತಿ ಸೇವೆ",
    },
    a11y: {
      skipToContent: "ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ಹೋಗಿ",
      mainNav: "ಮುಖ್ಯ ನ್ಯಾವಿಗೇಷನ್",
      languageSwitcher: "ಪ್ರದರ್ಶನ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
      openCart: "ಶಾಪಿಂಗ್ ಕಾರ್ಟ್ ತೆರೆಯಿರಿ",
      openMenu: "ನ್ಯಾವಿಗೇಷನ್ ಮೆನು ತೆರೆಯಿರಿ",
      closeMenu: "ನ್ಯಾವಿಗೇಷನ್ ಮೆನು ಮುಚ್ಚಿ",
      closeDialog: "ಸಂವಾದವನ್ನು ಮುಚ್ಚಿ",
      searchProducts: "ಹೆಸರು, SKU, ಮಾಡೆಲ್ ಅಥವಾ ಬ್ರಾಂಡ್ ಮೂಲಕ ಉತ್ಪನ್ನಗಳನ್ನು ಹುಡುಕಿ",
      videoPlayerRegion: "ಉತ್ಪನ್ನ ನಿರೂಪಕ ವೀಡಿಯೊ ಪ್ಲೇಯರ್",
      playVideo: "ವೀಡಿಯೊ ಪ್ಲೇ ಮಾಡಿ",
      pauseVideo: "ವೀಡಿಯೊ ವಿರಾಮಗೊಳಿಸಿ",
      muteVideo: "ಧ್ವನಿ ಮ್ಯೂಟ್ ಮಾಡಿ",
      unmuteVideo: "ಧ್ವನಿ ಅನ್‌ಮ್ಯೂಟ್ ಮಾಡಿ",
      replayVideo: "ವೀಡಿಯೊ ಮತ್ತೆ ಪ್ಲೇ ಮಾಡಿ",
      dismissVideo: "ಈ ಸೆಷನ್‌ಗೆ ವೀಡಿಯೊ ಪ್ಲೇಯರ್ ಮುಚ್ಚಿ",
      seekVideo: "ವೀಡಿಯೊ ಸಮಯ ಬದಲಾಯಿಸಿ",
      openAssistant: "ಸ್ಟೋರ್ ಮತ್ತು ಸೇವಾ ಸಹಾಯಕವನ್ನು ತೆರೆಯಿರಿ",
      closeAssistant: "ಸಹಾಯಕವನ್ನು ಮುಚ್ಚಿ",
      startVoiceInput: "ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಪ್ರಾರಂಭಿಸಿ",
      stopVoiceInput: "ಧ್ವನಿ ಇನ್‌ಪುಟ್ ನಿಲ್ಲಿಸಿ",
      readAloud: "ಪೂರ್ವವೀಕ್ಷಣೆಯನ್ನು ಓದಿ",
      stopReading: "ಓದುವುದನ್ನು ನಿಲ್ಲಿಸಿ",
    },
    banners: {
      sandboxMode:
        "ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ಮೋಡ್ ಸಕ್ರಿಯವಾಗಿದೆ: ಮಾಲೀಕರ ರುಜುವಾತುಗಳು ಮತ್ತು ಪಾವತಿ ಅನುಮೋದನೆ ಸಿಗುವವರೆಗೆ ಡೆಮೊ ಪಾವತಿ ಮತ್ತು ಮಾದರಿ ಡೇಟಾ ಸಕ್ರಿಯವಾಗಿರುತ್ತದೆ.",
      ownerVerifyNotice:
        "ಪ್ರಕಟಣೆಗೆ ಮುನ್ನ ಮಾಲೀಕರ ಪರಿಶೀಲನೆ ಅಗತ್ಯ: ಫೋನ್ (+91 9901041816), ವಿಳಾಸ (ರಾಮದುರ್ಗ, ಕರ್ನಾಟಕ 591123), GSTIN, ಬೆಲೆಗಳು ಮತ್ತು ಅಂಗಡಿ ಫೋಟೋಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
      legalReviewNotice:
        "ಕರಡು ನೀತಿ — ಸಾರ್ವಜನಿಕ ಪ್ರಾರಂಭಕ್ಕೆ ಮುನ್ನ ಮಾಲೀಕರು ಮತ್ತು ಅರ್ಹ ಭಾರತೀಯ ಕಾನೂನು ಸಲಹೆಗಾರರ ಪರಿಶೀಲನೆ ಅಗತ್ಯ.",
    },
    nav: {
      home: "ಮುಖಪುಟ",
      catalogue: "ಉತ್ಪನ್ನಗಳು",
      repairs: "ದುರಸ್ತಿ ಬುಕ್ ಮಾಡಿ",
      trackRepair: "ದುರಸ್ತಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ",
      about: "ನಮ್ಮ ಬಗ್ಗೆ",
      contact: "ಸಂಪರ್ಕಿಸಿ",
      cart: "ಕಾರ್ಟ್",
      admin: "ಅಡ್ಮಿನ್",
      legal: "ಕಾನೂನು ಮತ್ತು ನೀತಿಗಳು",
    },
    home: {
      heroEyebrow: "ರಾಮದುರ್ಗ, ಕರ್ನಾಟಕ 591123",
      heroTitle: "RAMESH ELECTRONICS AND HOME APPLIANCES",
      heroSubtitle:
        "ಪರಿಶೀಲಿಸಿದ ಮಾಡೆಲ್ ವಿವರಗಳು, ಪಾರದರ್ಶಕ GST ಬಿಲ್ಲಿಂಗ್ ಮತ್ತು ನಂಬಿಕಸ್ಥ ಅಂಗಡಿ ಅಥವಾ ಮನೆ ಬಾಗಿಲ ದುರಸ್ತಿ ಸೇವೆಯೊಂದಿಗೆ ನೈಜ ಗೃಹೋಪಯೋಗಿ ಉಪಕರಣಗಳು.",
      shopCatalogueCta: "ಉತ್ಪನ್ನಗಳನ್ನು ನೋಡಿ",
      bookRepairCta: "ದುರಸ್ತಿ ಸೇವೆ ಬುಕ್ ಮಾಡಿ",
      callStoreCta: "ಕರೆ ಮಾಡಿ +91 9901041816",
      whatsappCta: "ವಾಟ್ಸಾಪ್ ಸ್ಟೋರ್",
      featuredTitle: "ಪ್ರಮುಖ ಗೃಹೋಪಯೋಗಿ ಉಪಕರಣಗಳು",
      featuredSubtitle: "ನೈಜ SKU, ಪಾರದರ್ಶಕ MRP ಮತ್ತು ಮಾರಾಟ ಬೆಲೆ ಹಾಗೂ ಪರಿಶೀಲಿಸಿದ ವಿವರಗಳು.",
      viewAllProducts: "ಪೂರ್ಣ ಪಟ್ಟಿ ನೋಡಿ",
      repairHighlightsTitle: "ಪ್ರಮಾಣೀಕೃತ ಬಹು-ಉಪಕರಣ ದುರಸ್ತಿ",
      repairHighlightsDesc:
        "ಟಿವಿ, ವಾಷಿಂಗ್ ಮೆಷಿನ್, ರೆಫ್ರಿಜರೇಟರ್, ಎಸಿ, ಮೈಕ್ರೋವೇವ್, PCB / ಸರ್ಕ್ಯೂಟ್ ಬೋರ್ಡ್ ಮತ್ತು ಇತರ ಉಪಕರಣಗಳು — ಮಾಲೀಕರಿಂದ ಅನುಮೋದಿತ ಅಂದಾಜಿನೊಂದಿಗೆ ಅಂಗಡಿ ಅಥವಾ ಮನೆ ಭೇಟಿ ಸೇವೆ.",
      shopGalleryTitle: "ಪರಿಶೀಲಿಸಿದ ಅಂಗಡಿ ಫೋಟೋಗಳು ಮತ್ತು ವೀಡಿಯೊಗಳು",
      shopGalleryPending:
        "ಮಾಲೀಕರಿಂದ ಪರಿಶೀಲಿಸಲಾದ ಅಂಗಡಿ ಫೋಟೋಗಳು ಅಥವಾ ವೀಡಿಯೊಗಳನ್ನು ಇನ್ನೂ ಅಪ್‌ಲೋಡ್ ಮಾಡಲಾಗಿಲ್ಲ. ಪ್ರಾರಂಭಕ್ಕೆ ಮುನ್ನ ಅಡ್ಮಿನ್ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ನೈಜ ಫೋಟೋಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.",
      trustGenuine: "ನೈಜ SKU ಮತ್ತು ಪರಿಶೀಲಿಸಿದ ವಿವರಗಳು",
      trustTransparent: "GST ವಿವರ ಮತ್ತು ಸಹಿ ಮಾಡಿದ ವೆಬ್‌ಹುಕ್",
      trustLocalService: "ರಾಮದುರ್ಗದಲ್ಲಿ ಅಂಗಡಿ ಮತ್ತು ಮನೆ ಸೇವೆ",
      trustPrivacy: "ಖಾಸಗಿ OTP-ಸುರಕ್ಷಿತ ದುರಸ್ತಿ ಟ್ರ್ಯಾಕಿಂಗ್",
    },
    about: {
      title: "RAMESH ELECTRONICS AND HOME APPLIANCES ಬಗ್ಗೆ",
      intro:
        "ರಾಮದುರ್ಗ, ಕರ್ನಾಟಕ (591123) ಮತ್ತು ಸುತ್ತಮುತ್ತಲಿನ ಪ್ರದೇಶಗಳಲ್ಲಿ ಗುಣಮಟ್ಟದ ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್, ಗೃಹೋಪಯೋಗಿ ಉಪಕರಣಗಳು ಮತ್ತು ನಂಬಿಕಸ್ಥ ತಾಂತ್ರಿಕ ದುರಸ್ತಿ ಸೇವೆಯನ್ನು ನೀಡುತ್ತಿದ್ದೇವೆ.",
      missionTitle: "ನಮ್ಮ ಬದ್ಧತೆ",
      missionBody:
        "ಪ್ರಾಮಾಣಿಕ ವಿವರಗಳು, ಸ್ಪಷ್ಟ GST-ಅನುಸರಣಾ ಬೆಲೆಗಳು, ತಯಾರಕರ ವಾರಂಟಿ ಮತ್ತು ಕೆಲಸ ಪ್ರಾರಂಭಿಸುವ ಮೊದಲು ಅನುಮೋದಿಸಲಾದ ಪಾರದರ್ಶಕ ದುರಸ್ತಿ ಅಂದಾಜಿನಲ್ಲಿ ನಾವು ನಂಬಿಕೆ ಇಡುತ್ತೇವೆ.",
      servicesTitle: "ನಾವು ನೀಡುವ ಸೇವೆಗಳು",
      servicesList: [
        "ಟಿವಿ, ವಾಷಿಂಗ್ ಮೆಷಿನ್, ರೆಫ್ರಿಜರೇಟರ್, ಎಸಿ, ಮೈಕ್ರೋವೇವ್ ಮತ್ತು ಗೃಹೋಪಯೋಗಿ ಉಪಕರಣಗಳ ಮಾರಾಟ",
        "ರಾಮದುರ್ಗ ಮತ್ತು ಸುತ್ತಮುತ್ತ ಅಂಗಡಿ ಹಾಗೂ ಮನೆ ಭೇಟಿ ತಂತ್ರಜ್ಞರ ಸೇವೆ",
        "ತರಬೇತಿ ಪಡೆದ ತಂತ್ರಜ್ಞರಿಂದ ಮಾತ್ರ ಸುರಕ್ಷಿತ PCB / ಇನ್ವರ್ಟರ್ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆ",
        "ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ ಮತ್ತು ಕನ್ನಡದಲ್ಲಿ ಗೌಪ್ಯತೆ-ಕೇಂದ್ರಿತ ಗ್ರಾಹಕ ಸೇವೆ",
      ],
      verifyChecklistTitle: "ಪ್ರಕಟಣೆ-ಪೂರ್ವ ಮಾಲೀಕರ ಪರಿಶೀಲನೆ",
      verifyChecklistBody:
        "ಲೈವ್ ಪ್ರಾರಂಭಕ್ಕೆ ಮುನ್ನ ಮಾಲೀಕರು ವ್ಯಾಪಾರ ನೋಂದಣಿ, GSTIN, ನಿಖರ ವಿಳಾಸ, ಸಮಯ, ಫೋನ್ (+91 9901041816) ಮತ್ತು ನೈಜ ಅಂಗಡಿ ಫೋಟೋಗಳನ್ನು ದೃಢೀಕರಿಸಬೇಕು.",
    },
    contact: {
      title: "RAMESH ELECTRONICS AND HOME APPLIANCES ಸಂಪರ್ಕಿಸಿ",
      subtitle: "ಫೋನ್, ವಾಟ್ಸಾಪ್ ಅಥವಾ ರಾಮದುರ್ಗದ ನಮ್ಮ ಶೋರೂಮ್‌ಗೆ ಭೇಟಿ ನೀಡಿ.",
      phoneLabel: "ಫೋನ್",
      whatsappLabel: "ವಾಟ್ಸಾಪ್",
      addressLabel: "ಅಂಗಡಿ ವಿಳಾಸ",
      hoursLabel: "ಸೇವಾ ಸಮಯ (ಮಾಲೀಕರ ಪರಿಶೀಲನೆ ಬಾಕಿ)",
      hoursValue: "ಸೋಮ–ಶನಿ: ಬೆಳಿಗ್ಗೆ 9:30 – ರಾತ್ರಿ 8:30 | ಭಾನು: ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಮೂಲಕ",
      mapTitle: "ಸ್ಥಳ ನಕ್ಷೆ — ರಾಮದುರ್ಗ, ಕರ್ನಾಟಕ 591123",
      openInMaps: "ಗೂಗಲ್ ಮ್ಯಾಪ್ಸ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ",
      verifyReminder:
        "ಮುಖ್ಯ ಸೂಚನೆ: ಸಾರ್ವಜನಿಕ ಪ್ರಕಟಣೆಗೆ ಮುನ್ನ ಫೋನ್ (+91 9901041816) ಮತ್ತು ವಿಳಾಸ (ರಾಮದುರ್ಗ, ಕರ್ನಾಟಕ 591123) ಮಾಲೀಕರಿಂದ ಪರಿಶೀಲಿಸಲ್ಪಡಬೇಕು.",
      mediaSectionTitle: "ಪರಿಶೀಲಿಸಿದ ಅಂಗಡಿ ಫೋಟೋಗಳು ಮತ್ತು ವೀಡಿಯೊಗಳು",
      mediaPendingNotice:
        "ಮಾಲೀಕರು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಪರಿಶೀಲಿಸಿದ ನಂತರ ನೈಜ ಶೋರೂಮ್ ಫೋಟೋಗಳು/ವೀಡಿಯೊಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.",
    },
    catalogue: {
      title: "ಉಪಕರಣಗಳ ಪಟ್ಟಿ",
      searchPlaceholder: "ಮಾಡೆಲ್, SKU, ಬ್ರಾಂಡ್ ಅಥವಾ ಉಪಕರಣ ಹುಡುಕಿ...",
      allCategories: "ಎಲ್ಲಾ ವರ್ಗಗಳು",
      allBrands: "ಎಲ್ಲಾ ಬ್ರಾಂಡ್‌ಗಳು",
      inStockOnly: "ಸ್ಟಾಕ್ ಇರುವವು ಮಾತ್ರ",
      sortLabel: "ವಿಂಗಡಿಸಿ",
      sortFeatured: "ಪ್ರಮುಖ",
      sortPriceAsc: "ಬೆಲೆ: ಕಡಿಮೆಯಿಂದ ಹೆಚ್ಚು",
      sortPriceDesc: "ಬೆಲೆ: ಹೆಚ್ಚಿನಿಂದ ಕಡಿಮೆ",
      skuLabel: "SKU",
      modelLabel: "ಮಾಡೆಲ್",
      mrpLabel: "MRP",
      priceLabel: "ಮಾರಾಟ ಬೆಲೆ",
      gstIncluded: "ಎಲ್ಲಾ ತೆರಿಗೆಗಳು (GST) ಒಳಗೊಂಡಿವೆ",
      offLabel: "ರಿಯಾಯಿತಿ",
      inStock: "ಸ್ಟಾಕ್ ಇದೆ",
      outOfStock: "ಸ್ಟಾಕ್ ಇಲ್ಲ",
      addToCart: "ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ",
      viewDetails: "ವಿವರಗಳನ್ನು ನೋಡಿ",
      noProducts: "ಯಾವುದೇ ಹೊಂದಾಣಿಕೆಯ ಉಪಕರಣಗಳು ಕಂಡುಬಂದಿಲ್ಲ.",
      verifiedSpecsTitle: "ಪರಿಶೀಲಿಸಿದ ವಿವರಗಳು",
      warrantyTitle: "ವಾರಂಟಿ ಮಾಹಿತಿ",
      legalMetrologyTitle: "ಲೀಗಲ್ ಮೆಟ್ರಾಲಜಿ ಮತ್ತು GST ವಿವರಗಳು",
      countryOfOrigin: "ಮೂಲ ದೇಶ",
      netQuantity: "ನಿವ್ವಳ ಪ್ರಮಾಣ / ಬಾಕ್ಸ್ ವಿವರ",
      hsnCode: "HSN ಕೋಡ್",
      sampleRecordNotice: "ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ಮಾದರಿ ದಾಖಲೆ — ಲೈವ್ ಮಾರಾಟಕ್ಕೆ ಮುನ್ನ MRP, ಬೆಲೆ ಮತ್ತು ಸ್ಟಾಕ್ ಪರಿಶೀಲಿಸಿ.",
    },
    cart: {
      title: "ಶಾಪಿಂಗ್ ಕಾರ್ಟ್",
      empty: "ನಿಮ್ಮ ಕಾರ್ಟ್ ಸದ್ಯಕ್ಕೆ ಖಾಲಿಯಾಗಿದೆ.",
      continueShopping: "ಉತ್ಪನ್ನಗಳನ್ನು ನೋಡಿ",
      subtotal: "ಉಪ-ಮೊತ್ತ (GST ಒಳಗೊಂಡಂತೆ)",
      discount: "MRP ಮೇಲೆ ಉಳಿತಾಯ",
      shipping: "ಶಿಪ್ಪಿಂಗ್ ಮತ್ತು ವಿತರಣೆ",
      gstBreakdown: "ಒಳಗೊಂಡಿರುವ GST ವಿವರ",
      total: "ಒಟ್ಟು ಮೊತ್ತ",
      proceedCheckout: "ಚೆಕ್‌ಔಟ್‌ಗೆ ಮುಂದುವರಿಯಿರಿ",
      remove: "ತೆಗೆದುಹಾಕಿ",
      checkoutTitle: "ಸುರಕ್ಷಿತ ಚೆಕ್‌ಔಟ್",
      customerName: "ಪೂರ್ಣ ಹೆಸರು",
      phone: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (+91)",
      emailOptional: "ಇಮೇಲ್ (ಐಚ್ಛಿಕ, ಬಿಲ್‌ಗಾಗಿ)",
      addressLine1: "ಮನೆ / ಬೀದಿ / ಪ್ರದೇಶ",
      addressLine2: "ಲ್ಯಾಂಡ್‌ಮಾರ್ಕ್ (ಐಚ್ಛಿಕ)",
      city: "ನಗರ / ಪಟ್ಟಣ",
      state: "ರಾಜ್ಯ",
      pincode: "ಪಿನ್ ಕೋಡ್ (6 ಅಂಕೆಗಳು)",
      marketingConsent: "ಐಚ್ಛಿಕ: ಸ್ಟೋರ್ ಆಫರ್ ಮತ್ತು ಅಪ್‌ಡೇಟ್‌ಗಳನ್ನು ಕಳುಹಿಸಿ (ನೀವು ಯಾವಾಗ ಬೇಕಾದರೂ ನಿಲ್ಲಿಸಬಹುದು).",
      privacySummary:
        "ನಿಮ್ಮ ಆರ್ಡರ್ ಪೂರೈಸಲು ಮತ್ತು GST ಬಿಲ್ಲಿಂಗ್‌ಗಾಗಿ ಮಾತ್ರ ಕನಿಷ್ಠ ಮಾಹಿತಿಯನ್ನು ಸಂಗ್ರಹಿಸುತ್ತೇವೆ. ಕಾರ್ಡ್ ವಿವರ ಅಥವಾ UPI PIN ಅನ್ನು ಎಂದಿಗೂ ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ.",
      placeOrder: "ಆರ್ಡರ್ ರಚಿಸಿ ಮತ್ತು ಪಾವತಿಗೆ ಮುಂದುವರಿಯಿರಿ",
      demoPaymentBanner: "ಡೆಮೊ / ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ಪಾವತಿ ಮೋಡ್ — ನೈಜ ಶುಲ್ಕವಲ್ಲ",
      demoPaymentNotice:
        "ಲೈವ್ ರೇಜರ್‌ಪೇ ರುಜುವಾತುಗಳನ್ನು ಇನ್ನೂ ಕಾನ್ಫಿಗರ್ ಮಾಡಲಾಗಿಲ್ಲ. ಸರ್ವರ್-ಸೈಡ್ HMAC-SHA256 ವೆಬ್‌ಹುಕ್ ಪರಿಶೀಲನೆಯನ್ನು ಪರೀಕ್ಷಿಸಲು ಕೆಳಗಿನ ಸಿಮ್ಯುಲೇಟರ್ ಬಳಸಿ.",
      simulateSuccess: "ಸಹಿ ಮಾಡಿದ ಯಶಸ್ವಿ ಪಾವತಿ ವೆಬ್‌ಹುಕ್ ಕಳುಹಿಸಿ",
      simulateFailure: "ಸಹಿ ಮಾಡಿದ ವಿಫಲ ಪಾವತಿ ವೆಬ್‌ಹುಕ್ ಕಳುಹಿಸಿ",
      simulateDuplicate: "ನಕಲಿ ವೆಬ್‌ಹುಕ್ ಮರುಕಳುಹಿಸಿ (ಇಡೆಂಪೊಟೆನ್ಸಿ ಪರೀಕ್ಷೆ)",
      orderConfirmed: "ಸಹಿ ಮಾಡಿದ ವೆಬ್‌ಹುಕ್ ಮೂಲಕ ಪಾವತಿ ದೃಢೀಕರಿಸಲಾಗಿದೆ! ಆರ್ಡರ್ ಖಚಿತವಾಗಿದೆ.",
      paymentFailed: "ಪಾವತಿ ವಿಫಲವಾಗಿದೆ (ವೆಬ್‌ಹುಕ್ ಮೂಲಕ ಪರಿಶೀಲಿಸಲಾಗಿದೆ). ಸ್ಟಾಕ್ ಕಡಿತವಾಗಿಲ್ಲ.",
      paymentPending: "ಪಾವತಿ ಗೇಟ್‌ವೇ ದೃಢೀಕರಣಕ್ಕಾಗಿ ಕಾಯಲಾಗುತ್ತಿದೆ.",
      viewOrderStatus: "ಆರ್ಡರ್ ರಸೀದಿ ನೋಡಿ",
      orderAccessNotice: "ಆರ್ಡರ್ ದಾಖಲೆಗಳು ಖಾಸಗಿಯಾಗಿವೆ; ವೀಕ್ಷಿಸಲು ಸಹಿ ಮಾಡಿದ ಲಿಂಕ್, OTP ಅಥವಾ ಅಡ್ಮಿನ್ ಲಾಗಿನ್ ಅಗತ್ಯ.",
    },
    repairs: {
      title: "ಉಪಕರಣ ದುರಸ್ತಿ ಸೇವೆ ಬುಕ್ ಮಾಡಿ",
      subtitle: "ಟಿವಿ, ವಾಷಿಂಗ್ ಮೆಷಿನ್, ರೆಫ್ರಿಜರೇಟರ್, ಎಸಿ, ಮೈಕ್ರೋವೇವ್, PCB ಮತ್ತು ಇತರ ಉಪಕರಣಗಳು — ಅಂಗಡಿ ಅಥವಾ ಮನೆ ಭೇಟಿ.",
      serviceTypeLabel: "ಸೇವೆಯ ವಿಧ",
      shopService: "ಅಂಗಡಿಗೆ ತಂದುಕೊಡಿ (ರಾಮದುರ್ಗ)",
      homeService: "ಮನೆ ಭೇಟಿ ತಂತ್ರಜ್ಞ",
      applianceLabel: "ಉಪಕರಣ ವರ್ಗ",
      brandLabel: "ಬ್ರಾಂಡ್",
      modelLabel: "ಮಾಡೆಲ್ ಸಂಖ್ಯೆ",
      faultLabel: "ದೋಷ / ದೂರಿನ ವಿವರ",
      faultPlaceholder: "ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ (ಉದಾ: ಕೂಲಿಂಗ್ ಇಲ್ಲ, ಡಿಸ್‌ಪ್ಲೇ ಲೈನ್, ಸ್ಪಿನ್ ದೋಷ)...",
      photoLabel: "ಐಚ್ಛಿಕ ದೋಷ ಫೋಟೋ (JPEG, PNG, WebP — ಗರಿಷ್ಠ 5 MB)",
      photoHelp: "ಫೋಟೋಗಳನ್ನು ತಂತ್ರಜ್ಞರ ಪರೀಕ್ಷೆಗಾಗಿ ಮಾತ್ರ ಖಾಸಗಿಯಾಗಿ ಸಂಗ್ರಹಿಸಲಾಗುತ್ತದೆ.",
      photoConsentLabel:
        "RAMESH ELECTRONICS AND HOME APPLIANCES ಮೂಲಕ ದುರಸ್ತಿ ಪರೀಕ್ಷೆಗಾಗಿ ಈ ಫೋಟೋವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ನಾನು ಒಪ್ಪುತ್ತೇನೆ.",
      customerNameLabel: "ಗ್ರಾಹಕರ ಪೂರ್ಣ ಹೆಸರು",
      phoneLabel: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (+91)",
      addressLabel: "ಸೇವಾ ವಿಳಾಸ (ಮನೆ ಭೇಟಿಗೆ ಅಗತ್ಯ)",
      preferredSlotLabel: "ಆದ್ಯತೆಯ ದಿನಾಂಕ / ಸಮಯ",
      submitBooking: "ದುರಸ್ತಿ ವಿನಂತಿ ಸಲ್ಲಿಸಿ",
      bookingSuccessTitle: "ದುರಸ್ತಿ ವಿನಂತಿ ನೋಂದಾಯಿಸಲಾಗಿದೆ",
      trackingTokenLabel: "ನಿಮ್ಮ ಖಾಸಗಿ ಟ್ರ್ಯಾಕಿಂಗ್ ಟೋಕನ್",
      saveTokenWarning:
        "ಈ ಟೋಕನ್ ಅನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇರಿಸಿ. ನಿಮ್ಮ ಗೌಪ್ಯತೆಗಾಗಿ ಸ್ಥಿತಿ ವೀಕ್ಷಿಸಲು ಈ ಟೋಕನ್ ಮತ್ತು ನೋಂದಾಯಿತ ಮೊಬೈಲ್ OTP ಎರಡೂ ಅಗತ್ಯ.",
      goToTracking: "ಖಾಸಗಿ ದುರಸ್ತಿ ಟ್ರ್ಯಾಕಿಂಗ್‌ಗೆ ಹೋಗಿ",
      trackTitle: "ಖಾಸಗಿ ದುರಸ್ತಿ ಸ್ಥಿತಿ ಟ್ರ್ಯಾಕಿಂಗ್",
      trackSubtitle: "ರ‍್ಯಾಂಡಮ್ ಟ್ರ್ಯಾಕಿಂಗ್ ಟೋಕನ್ + ಮೊಬೈಲ್ OTP ಪರಿಶೀಲನೆಯಿಂದ ಸುರಕ್ಷಿತವಾಗಿದೆ.",
      privacyGateNotice:
        "ಗ್ರಾಹಕರ ವಿವರಗಳು, ಫೋಟೋಗಳು ಮತ್ತು ಅಂದಾಜುಗಳು ಎಂದಿಗೂ ಸಾರ್ವಜನಿಕವಾಗಿ ಕಾಣಿಸುವುದಿಲ್ಲ. OTP ಪಡೆಯಲು ಟೋಕನ್ ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.",
      enterTokenLabel: "ಟ್ರ್ಯಾಕಿಂಗ್ ಟೋಕನ್ (ಉದಾ. REHA-XXXX-...)",
      enterPhoneLabel: "ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ",
      requestOtpBtn: "ಪರಿಶೀಲನಾ OTP ಕಳುಹಿಸಿ",
      enterOtpLabel: "6-ಅಂಕಿಯ OTP ನಮೂದಿಸಿ",
      verifyOtpBtn: "ಪರಿಶೀಲಿಸಿ ಮತ್ತು ದಾಖಲೆ ನೋಡಿ",
      estimateTitle: "ಸೇವಾ ಅಂದಾಜು ಮತ್ತು ಅನುಮೋದನೆ",
      partsCost: "ಬಿಡಿಭಾಗಗಳು",
      laborCost: "ಸೇವೆ / ಶ್ರಮ ಶುಲ್ಕ",
      gstCost: "GST (18%)",
      totalEstimate: "ಒಟ್ಟು ಅಂದಾಜು",
      ownerApprovedBadge: "ಮಾಲೀಕರಿಂದ ಅನುಮೋದಿತ ಅಂದಾಜು",
      ownerPendingBadge: "ಮಾಲೀಕರ ಪರಿಶೀಲನೆ ಬಾಕಿ",
      approveEstimateBtn: "ಅಂದಾಜನ್ನು ಅನುಮೋದಿಸಿ ಮತ್ತು ದುರಸ್ತಿ ಮುಂದುವರಿಸಿ",
      estimateApprovedMsg: "ಅಂದಾಜು ಅನುಮೋದಿಸಲಾಗಿದೆ! ನಮ್ಮ ತಂತ್ರಜ್ಞರು ದುರಸ್ತಿ ಮುಂದುವರಿಸುತ್ತಾರೆ.",
      statuses: {
        requested: "ವಿನಂತಿಸಲಾಗಿದೆ",
        accepted: "ಸ್ವೀಕರಿಸಲಾಗಿದೆ",
        scheduled: "ನಿಗದಿಪಡಿಸಲಾಗಿದೆ",
        diagnosis: "ಪರೀಕ್ಷೆ ನಡೆಯುತ್ತಿದೆ",
        estimate_approved: "ಅಂದಾಜು ಅನುಮೋದಿತ",
        repairing: "ದುರಸ್ತಿ ನಡೆಯುತ್ತಿದೆ",
        completed: "ಪೂರ್ಣಗೊಂಡಿದೆ",
        cancelled: "ರದ್ದುಗೊಂಡಿದೆ",
      },
    },
    ai: {
      title: "ಸ್ಟೋರ್ ಮತ್ತು ಸೇವಾ ಸಹಾಯಕ",
      subtitle: "ಪರಿಶೀಲಿಸಿದ ಉತ್ಪನ್ನ ಮತ್ತು ಸೇವಾ ದಾಖಲೆಗಳ ಆಧಾರದ ಮೇಲೆ ಮಾತ್ರ (EN / HI / KN)",
      providerDisabledBadge: "ಬಾಹ್ಯ LLM ನಿಷ್ಕ್ರಿಯ — ಪರಿಶೀಲಿಸಿದ ಕ್ಯಾಟಲಾಗ್ ಹುಡುಕಾಟ ಸಕ್ರಿಯ",
      providerLiveBadge: "ಸರ್ವರ್ AI ಪೂರೈಕೆದಾರ ಸಂಪರ್ಕಿತವಾಗಿದೆ",
      inputPlaceholder: "ಪರಿಶೀಲಿಸಿದ ವಿವರ, ಸ್ಟಾಕ್, ಬೆಲೆ ಅಥವಾ ದುರಸ್ತಿ ಬಗ್ಗೆ ಕೇಳಿ...",
      send: "ಕಳುಹಿಸಿ",
      humanHandoffTitle: "ತಂತ್ರಜ್ಞರು ಅಥವಾ ಅಂಗಡಿ ಸಿಬ್ಬಂದಿಯೊಂದಿಗೆ ಮಾತನಾಡಬೇಕೇ?",
      voiceNoticeTitle: "ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಗೌಪ್ಯತೆ ಮತ್ತು ಅನುಮತಿ ಸೂಚನೆ",
      voiceNoticeBody:
        "ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್ ಮಾತನ್ನು ಪಠ್ಯಕ್ಕೆ ಪರಿವರ್ತಿಸಲು ಬ್ರೌಸರ್ ಸ್ಪೀಚ್ ಸೇವೆಯನ್ನು ಬಳಸುತ್ತದೆ. ನಮ್ಮ ಸರ್ವರ್ ಆಡಿಯೊ ರೆಕಾರ್ಡ್ ಮಾಡುವುದಿಲ್ಲ. ನೀವು ಅನುಮತಿ ನಿರಾಕರಿಸಬಹುದು.",
      voiceAllowBtn: "ಅನುಮತಿ ನೀಡಿ ಮತ್ತು ಮಾತನಾಡಿ",
      voiceCancelBtn: "ಪಠ್ಯ ಬಳಸಿ",
      voiceListening: "ಆಲಿಸಲಾಗುತ್ತಿದೆ... ಈಗ ಮಾತನಾಡಿ",
      voiceDeniedError:
        "ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಪಠ್ಯ ಚಾಟ್ ಲಭ್ಯವಿದೆ, ಅಥವಾ +91 9901041816 ಗೆ ಕರೆ ಮಾಡಿ.",
      voiceUnsupportedError: "ಈ ಸಾಧನದಲ್ಲಿ ಬ್ರೌಸರ್ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.",
      groundedNotice:
        "ಉತ್ತರಗಳು ಅನುಮೋದಿತ ಅಂಗಡಿ ದಾಖಲೆಗಳನ್ನು ಮಾತ್ರ ಬಳಸುತ್ತವೆ. ಅಪಾಯಕಾರಿ ವಿದ್ಯುತ್ ದುರಸ್ತಿ ಸಲಹೆ ನೀಡುವುದಿಲ್ಲ.",
      hazardousRefusalTitle: "ವಿದ್ಯುತ್ ಸುರಕ್ಷತಾ ಎಚ್ಚರಿಕೆ — ಪ್ರಮಾಣೀಕೃತ ತಂತ್ರಜ್ಞರ ಸೇವೆ ಅಗತ್ಯ",
    },
    video: {
      badge: "ಉತ್ಪನ್ನ ನಿರೂಪಕ",
      characterCaption: "ಅಧಿಕೃತ ನಿರೂಪಕ (ಹಳದಿ ಅಂಚಿನ ರಾಯಲ್ ಬ್ಲೂ ಸೀರೆ)",
      fallbackTitle: "ವೀಡಿಯೊ ಕ್ಲಿಪ್ ಇನ್ನೂ ಪ್ರಕಟವಾಗಿಲ್ಲ",
      fallbackSubtitle:
        "ಈ SKU ಮತ್ತು ಭಾಷೆಗೆ ಅನುಮೋದಿತ MP4 ಕ್ಲಿಪ್ ಇನ್ನೂ ಪ್ರಕಟವಾಗಿಲ್ಲ. ನಾವು CSS ಅನಿಮೇಷನ್ ಅನ್ನು ವೀಡಿಯೊ ಎಂದು ತೋರಿಸುವುದಿಲ್ಲ.",
      textVoicePreviewBtn: "ಪಠ್ಯ ಮತ್ತು ಧ್ವನಿ ಪೂರ್ವವೀಕ್ಷಣೆ",
      reducedMotionNote: "ಕಡಿಮೆ ಚಲನೆ ಸಕ್ರಿಯ — ಆಟೋಪ್ಲೇ ನಿಲ್ಲಿಸಲಾಗಿದೆ.",
      dataSaverNote: "ಡೇಟಾ ಸೇವರ್ ಸಕ್ರಿಯ — ವೀಡಿಯೊ ಲೋಡ್ ಮಾಡಲು ಪ್ಲೇ ಒತ್ತಿರಿ.",
      replay: "ಮತ್ತೆ ಪ್ಲೇ ಮಾಡಿ",
      dismissedNotice: "ಈ ಸೆಷನ್‌ಗೆ ನಿರೂಪಕ ಮುಚ್ಚಲಾಗಿದೆ.",
      unmuteHint: "ಪೂರ್ವನಿಯೋಜಿತವಾಗಿ ಮ್ಯೂಟ್ — ಆಡಿಯೊಗಾಗಿ ಅನ್‌ಮ್ಯೂಟ್ ಕ್ಲಿಕ್ ಮಾಡಿ.",
    },
    admin: {
      title: "ಅಡ್ಮಿನ್ ಕಾರ್ಯಾಚರಣೆ ಕನ್ಸೋಲ್",
      loginTitle: "ಮಾಲೀಕ / ಸಿಬ್ಬಂದಿ ಲಾಗಿನ್",
      setupTitle: "ಆರಂಭಿಕ ಮಾಲೀಕ ಖಾತೆ ಸೆಟಪ್",
      setupNotice:
        "ಯಾವುದೇ ಡೀಫಾಲ್ಟ್ ಅಡ್ಮಿನ್ ಪಾಸ್‌ವರ್ಡ್ ಇಲ್ಲ. ಮಾಲೀಕ ಖಾತೆ ರಚಿಸಲು ಸರ್ವರ್‌ನ ADMIN_BOOTSTRAP_TOKEN ನಮೂದಿಸಿ.",
      email: "ಇಮೇಲ್ ವಿಳಾಸ",
      password: "ಬಲವಾದ ಪಾಸ್‌ವರ್ಡ್ (ಕನಿಷ್ಠ 10 ಅಕ್ಷರಗಳು)",
      bootstrapToken: "ಒನ್-ಟೈಮ್ ಬೂಟ್‌ಸ್ಟ್ರ್ಯಾಪ್ ಟೋಕನ್",
      totpCode: "6-ಅಂಕಿಯ ಆಥೆಂಟಿಕೇಟರ್ ಕೋಡ್ (MFA)",
      signIn: "ಸೈನ್ ಇನ್",
      signOut: "ಸೈನ್ ಔಟ್",
      tabs: {
        products: "ಉತ್ಪನ್ನಗಳು",
        orders: "ಆರ್ಡರ್‌ಗಳು",
        repairs: "ದುರಸ್ತಿಗಳು",
        customers: "ಗ್ರಾಹಕರು",
        videos: "ವೀಡಿಯೊ ನಿರೂಪಕ",
        audit: "ಆಡಿಟ್ ಲಾಗ್‌ಗಳು",
        backup: "ಬ್ಯಾಕಪ್ ಮತ್ತು ರಫ್ತು",
      },
    },
    errors: {
      requiredField: "ದಯವಿಟ್ಟು ಎಲ್ಲಾ ಅಗತ್ಯ ಕ್ಷೇತ್ರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ.",
      invalidPhone: "ಮಾನ್ಯವಾದ 10-ಅಂಕಿಯ ಭಾರತೀಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.",
      invalidPincode: "ಮಾನ್ಯವಾದ 6-ಅಂಕಿಯ ಪಿನ್ ಕೋಡ್ ನಮೂದಿಸಿ.",
      photoConsentRequired: "ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡುವ ಮೊದಲು ಒಪ್ಪಿಗೆ ಬಾಕ್ಸ್ ಅನ್ನು ಆಯ್ಕೆಮಾಡಬೇಕು.",
      invalidFileType: "ಅಮಾನ್ಯ ಫೈಲ್ ಪ್ರಕಾರ. ನೈಜ JPEG, PNG ಅಥವಾ WebP ಫೈಲ್ ಮಾತ್ರ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.",
      fileTooLarge: "ಫೈಲ್ ಅನುಮತಿಸಲಾದ ಗರಿಷ್ಠ ಗಾತ್ರಕ್ಕಿಂತ ದೊಡ್ಡದಾಗಿದೆ.",
      unauthorized: "ದೃಢೀಕರಣ ಅಗತ್ಯವಿದೆ. ದಯವಿಟ್ಟು ಸೈನ್ ಇನ್ ಮಾಡಿ ಅಥವಾ OTP ಪರಿಶೀಲಿಸಿ.",
      forbidden: "ಈ ಸಂಪನ್ಮೂಲವನ್ನು ಪ್ರವೇಶಿಸಲು ನಿಮಗೆ ಅನುಮತಿ ಇಲ್ಲ.",
      rateLimited: "ಹಲವು ವಿನಂತಿಗಳು ಬಂದಿವೆ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.",
      invalidOtp: "ತಪ್ಪಾದ ಪರಿಶೀಲನಾ ಕೋಡ್. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      otpExpired: "OTP ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಹೊಸ OTP ಕೇಳಿ.",
      serverError: "ಸರ್ವರ್ ದೋಷ ಸಂಭವಿಸಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಅಂಗಡಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
      networkError: "ಸರ್ವರ್ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ.",
      outOfStock: "ಕೇಳಿದ ಪ್ರಮಾಣವು ಲಭ್ಯವಿರುವ ಸ್ಟಾಕ್‌ಗಿಂತ ಹೆಚ್ಚಾಗಿದೆ.",
      paymentUnavailableProd:
        "ಪ್ರೊಡಕ್ಷನ್‌ಗಾಗಿ ಆನ್‌ಲೈನ್ ಪಾವತಿ ಗೇಟ್‌ವೇ ರುಜುವಾತುಗಳನ್ನು ಇನ್ನೂ ಕಾನ್ಫಿಗರ್ ಮಾಡಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಅಂಗಡಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    },
    legal: {
      title: "ಕಾನೂನು, ಅನುಸರಣೆ ಮತ್ತು ಅಂಗಡಿ ನೀತಿಗಳು",
      privacy: "ಗೌಪ್ಯತಾ ನೀತಿ (DPDP ಕಾಯ್ದೆ)",
      terms: "ಸೇವಾ ನಿಯಮಗಳು",
      shipping: "ಶಿಪ್ಪಿಂಗ್ ಮತ್ತು ವಿತರಣೆ",
      returns: "ರಿಟರ್ನ್, ರೀಫಂಡ್ ಮತ್ತು ರದ್ದತಿ",
      warranty: "ವಾರಂಟಿ ನೀತಿ",
      repairTerms: "ದುರಸ್ತಿ ಸೇವಾ ನಿಯಮಗಳು",
      compliance: "ಭಾರತೀಯ ಇ-ಕಾಮರ್ಸ್, GST ಮತ್ತು ಲೀಗಲ್ ಮೆಟ್ರಾಲಜಿ",
      grievance: "ದೂರು ನಿವಾರಣೆ",
      deletionRequest: "ಡೇಟಾ ಅಳಿಸುವಿಕೆ ವಿನಂತಿ",
    },
  },
};

export function isSupportedLanguage(lang: string | null | undefined): lang is SupportedLanguage {
  return lang === "en-IN" || lang === "hi-IN" || lang === "kn-IN";
}

export function getTranslations(lang: string | null | undefined): TranslationDictionary {
  if (isSupportedLanguage(lang)) {
    return TRANSLATIONS[lang];
  }
  return TRANSLATIONS["en-IN"];
}

export function getProductLocalizedText(
  product: {
    name_en: string;
    name_hi: string;
    name_kn: string;
    description_en: string;
    description_hi: string;
    description_kn: string;
    warranty_summary_en: string;
    warranty_summary_hi: string;
    warranty_summary_kn: string;
  },
  lang: SupportedLanguage
) {
  if (lang === "hi-IN") {
    return {
      name: product.name_hi || product.name_en,
      description: product.description_hi || product.description_en,
      warranty: product.warranty_summary_hi || product.warranty_summary_en,
    };
  }
  if (lang === "kn-IN") {
    return {
      name: product.name_kn || product.name_en,
      description: product.description_kn || product.description_en,
      warranty: product.warranty_summary_kn || product.warranty_summary_en,
    };
  }
  return {
    name: product.name_en,
    description: product.description_en,
    warranty: product.warranty_summary_en,
  };
}
