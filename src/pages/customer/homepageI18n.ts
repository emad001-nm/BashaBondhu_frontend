export type SiteLanguage = 'en' | 'bn'

export interface HomepageCopy {
  brandTagline: string
  nav: {
    home: string
    services: string
    howItWorks: string
    professionals: string
    becomeProvider: string
    about: string
    contact: string
    login: string
    register: string
    myAccount: string
    overview: string
    myBookings: string
    browseServices: string
    signOut: string
    notifications: string
    noNotifications: string
    activeBookingsNote: (count: number) => string
    chooseLocation: string
    allLocations: string
    langToggle: string
    langAria: string
    menuOpen: string
    menuClose: string
    drawerAccountGuest: string
    drawerAccountGuestSub: string
    drawerAccountUser: string
    drawerBrowseLabel: string
    drawerLocationLabel: string
    drawerHelpTitle: string
    drawerHelpBody: string
    drawerHelpAction: string
  }
  hero: {
    kicker: string
    headline: string
    headlineAccent: string
    headlineLine2: string
    subcopy: string
    searchPlaceholder: string
    divisionPlaceholder: string
    districtPlaceholder: string
    searchBtn: string
    searchingBtn: string
    primaryCta: string
    divisionRequiredHint: string
    quickLabel: string
    trustVerified: string
    trustTransparent: string
    trustSupport: string
    photoCaptionTitle: string
    photoCaptionSub: string
  }
  categories: {
    eyebrow: string
    title: string
    subtitle: string
    viewAll: string
    loading: string
    error: string
    empty: string
  }
  searchResults: {
    eyebrow: string
    title: string
    checking: string
    emptyMatch: string
    emptyArea: string
    emptySub: string
    clearFilter: string
    priceOnRequest: string
    fromPrice: (amount: string) => string
    bookNow: string
    signInToBook: string
    warrantyBadge: (days: number | null) => string
    minutes: (mins: number) => string
  }
  popularServices: {
    eyebrow: string
    title: string
    subtitle: string
    browseAll: string
    empty: string
    emptySub: string
    fixedPrice: string
    startingFrom: string
    quoteRequired: string
    inspectionRequired: string
  }
  howItWorks: {
    eyebrow: string
    title: string
    subtitle: string
    steps: { title: string; text: string }[]
  }
  professionals: {
    eyebrow: string
    title: string
    subtitle: string
    viewAll: string
    verifiedBadge: string
    newMember: string
    ratingReviews: (rating: string, count: number) => string
    noReviewsYet: string
    jobsCompleted: (count: number) => string
    serviceAreasLabel: string
    skillsLabel: string
    memberSince: (label: string) => string
    viewProfile: string
    emptyTitle: string
    emptyBody: string
    emptyAction: string
    modalClose: string
    modalAboutTitle: string
    modalReviewsTitle: string
    modalNoReviews: string
    modalRequestService: string
    modalVerifiedNote: string
    modalError: string
    modalLoading: string
  }
  whyUs: {
    eyebrow: string
    title: string
    subtitle: string
    learnMore: string
    items: { title: string; text: string }[]
  }
  coverage: {
    eyebrow: string
    title: string
    subtitle: string
    legendActive: string
    legendSoon: string
    legendPlanned: string
    activeStatus: string
    soonStatus: string
    plannedStatus: string
    districtsCovered: (active: number, total: number) => string
    providersCount: (count: number) => string
    checkAreaBtn: string
    selectHint: string
    empty: string
  }
  promos: {
    eyebrow: string
    title: string
    subtitle: string
    copyCode: string
    copied: string
    useCode: string
    bookNow: string
    fallbackHeadline: string
    fallbackAccent: string
    fallbackSub: string
    minOrder: (amount: string) => string
    validUntil: (date: string) => string
    allServices: string
    selectedServices: (count: number) => string
    allAreas: string
    selectedAreas: (count: number) => string
    emptyTitle: string
    emptyBody: string
  }
  testimonials: {
    eyebrow: string
    title: string
    subtitle: string
    emptyTitle: string
    emptyBody: string
    emptyAction: string
  }
  providerCta: {
    eyebrow: string
    title: string
    body: string
    points: string[]
    primaryBtn: string
    secondaryBtn: string
  }
  faq: {
    eyebrow: string
    title: string
    subtitle: string
    contactLink: string
    items: { q: string; a: string }[]
  }
  footer: {
    aboutBlurb: string
    quickLinks: string
    supportLinks: string
    followUs: string
    supportCenter: string
    contactTitle: string
    contactFallback: string
    contactModalTitle: string
    contactModalSub: string
    helpCenter: string
    faqs: string
    terms: string
    privacy: string
    cancellation: string
    rights: (year: number, brand: string) => string
    tagline: string
    legalEmpty: string
  }
  mobileNav: {
    home: string
    services: string
    providers: string
    account: string
  }
}

export const COPY: Record<SiteLanguage, HomepageCopy> = {
  en: {
    brandTagline: 'Home Services Made Easy',
    nav: {
      home: 'Home',
      services: 'All Services',
      howItWorks: 'How It Works',
      professionals: 'Find Professionals',
      becomeProvider: 'Become a Provider',
      about: 'About Us',
      contact: 'Contact',
      login: 'Login',
      register: 'Register',
      myAccount: 'Account',
      overview: 'Overview',
      myBookings: 'My bookings',
      browseServices: 'Browse services',
      signOut: 'Sign out',
      notifications: 'Notifications',
      noNotifications: 'No new announcements right now.',
      activeBookingsNote: (count) => `You have ${count} active ${count === 1 ? 'booking' : 'bookings'}.`,
      chooseLocation: 'Select area',
      allLocations: 'All divisions',
      langToggle: 'বাংলা',
      langAria: 'Switch language to Bangla',
      menuOpen: 'Open navigation menu',
      menuClose: 'Close navigation menu',
      drawerAccountGuest: 'Welcome to BashaBondhu',
      drawerAccountGuestSub: 'Sign in or create an account',
      drawerAccountUser: 'Your account',
      drawerBrowseLabel: 'EXPLORE',
      drawerLocationLabel: 'Service area',
      drawerHelpTitle: 'Need help booking?',
      drawerHelpBody: 'Reach our support team for coverage or scheduling questions.',
      drawerHelpAction: 'Contact support',
    },
    hero: {
      kicker: '',
      headline: 'Reliable',
      headlineAccent: 'Home Services',
      headlineLine2: 'Right at Your Door.',
      subcopy: 'Book trusted professionals for all your home service needs quickly and easily.',
      searchPlaceholder: 'Search for service...',
      divisionPlaceholder: 'Division',
      districtPlaceholder: 'District',
      searchBtn: 'Search',
      searchingBtn: 'Checking…',
      primaryCta: 'Book a Service',
      divisionRequiredHint: 'Choose a division to check service coverage.',
      quickLabel: 'Popular:',
      trustVerified: 'Verified pros',
      trustTransparent: 'Upfront pricing',
      trustSupport: 'Local support',
      photoCaptionTitle: '',
      photoCaptionSub: '',
    },
    categories: {
      eyebrow: 'Services',
      title: 'Popular Service Categories',
      subtitle: '',
      viewAll: 'All services',
      loading: 'Loading categories…',
      error: 'Service categories could not be loaded. Please try again later.',
      empty: 'No service categories have been published yet.',
    },
    searchResults: {
      eyebrow: 'Area coverage check',
      title: 'Available services',
      checking: 'Checking live availability for your area…',
      emptyMatch: 'No services match that search term',
      emptyArea: 'No bookable services are active in this area yet',
      emptySub: 'Try a broader keyword or switch to another district.',
      clearFilter: 'Clear search',
      priceOnRequest: 'Quote on request',
      fromPrice: (amount) => `From ৳${amount}`,
      bookNow: 'Book service',
      signInToBook: 'Sign in to book',
      warrantyBadge: (days) => (days ? `${days}-day warranty` : 'Warranty covered'),
      minutes: (mins) => `~${mins} min`,
    },
    popularServices: {
      eyebrow: '',
      title: 'Popular services',
      subtitle: '',
      browseAll: 'All services',
      empty: 'No services published yet.',
      emptySub: 'Check back soon or search by area.',
      fixedPrice: 'Fixed',
      startingFrom: 'Starting from',
      quoteRequired: 'Quote required',
      inspectionRequired: 'Inspection',
    },
    howItWorks: {
      eyebrow: '',
      title: 'How It Works',
      subtitle: '',
      steps: [
        { title: 'Select a service', text: 'Pick what you need from the catalogue.' },
        { title: 'Describe your problem', text: 'Add a short note and optional photos.' },
        { title: 'Choose a location and schedule', text: 'Enter your location and preferred slot.' },
        { title: 'Receive a provider or quotation', text: 'Match instantly or compare written quotes.' },
        { title: 'Confirm your booking', text: 'Approve the price and schedule.' },
        { title: 'Receive professional service', text: 'Follow status updates through completion.' },
        { title: 'Review your experience', text: 'Rate the work once finished.' },
      ],
    },
    professionals: {
      eyebrow: '',
      title: 'Featured professionals',
      subtitle: '',
      viewAll: 'View all',
      verifiedBadge: 'Verified',
      newMember: 'New',
      ratingReviews: (rating, count) => `${rating} (${count})`,
      noReviewsYet: 'No reviews yet',
      jobsCompleted: (count) => `${count} ${count === 1 ? 'job' : 'jobs'}`,
      serviceAreasLabel: 'Areas',
      skillsLabel: 'Work',
      memberSince: (label) => `Joined ${label}`,
      viewProfile: 'View Profile',
      emptyTitle: 'No verified providers listed yet',
      emptyBody: 'Approved providers appear here once they activate their service areas.',
      emptyAction: 'Browse services',
      modalClose: 'Close profile',
      modalAboutTitle: 'Service summary',
      modalReviewsTitle: 'Verified customer reviews',
      modalNoReviews: 'No published reviews yet for this professional.',
      modalRequestService: 'Book a service',
      modalVerifiedNote: 'Identity and account status have been reviewed by the BashaBondhu operations team.',
      modalError: 'Could not load this profile right now.',
      modalLoading: 'Loading profile…',
    },
    whyUs: {
      eyebrow: '',
      title: 'Why Choose BashaBondhu?',
      subtitle: '',
      learnMore: 'Learn More',
      items: [
        { title: 'Verified professionals', text: 'Identity checked before accepting jobs.' },
        { title: 'Secure payment options', text: 'Clear records for every transaction.' },
        { title: 'Transparent pricing', text: 'Rates or quotes shown before you confirm.' },
        { title: 'Customer support', text: 'Help with bookings, changes, or issues.' },
        { title: 'Easy booking', text: 'Pick a service, address, and slot in minutes.' },
        { title: 'Service evidence', text: 'Before-and-after records when needed.' },
        { title: 'Service tracking', text: 'Follow each step from request to completion.' },
        { title: 'Warranty where applicable', text: 'Terms shown on eligible services upfront.' },
      ],
    },
    coverage: {
      eyebrow: '',
      title: 'Trusted Across Bangladesh',
      subtitle: '',
      legendActive: 'Active now',
      legendSoon: 'Coming soon',
      legendPlanned: 'Not open yet',
      activeStatus: 'Active',
      soonStatus: 'Coming soon',
      plannedStatus: 'Expanding later',
      districtsCovered: (active, total) => total > 0 ? `${active} of ${total} districts active` : 'Division-level status',
      providersCount: (count) => `${count} available ${count === 1 ? 'provider' : 'providers'}`,
      checkAreaBtn: 'Check services here',
      selectHint: 'Select a division to inspect coverage.',
      empty: 'Location coverage data is being configured.',
    },
    promos: {
      eyebrow: 'Promotional Offers',
      title: 'Current offers & coupons',
      subtitle: 'Active campaigns published directly from our promotions system.',
      copyCode: 'Copy code',
      copied: 'Copied!',
      useCode: 'Use code:',
      bookNow: 'Book Now',
      fallbackHeadline: 'Book Verified Pros',
      fallbackAccent: 'Fast & Easy!',
      fallbackSub: 'Clear rates, live tracking & warranty support.',
      minOrder: (amount) => `Min. booking ৳${amount}`,
      validUntil: (date) => `Valid through ${date}`,
      allServices: 'All eligible services',
      selectedServices: (count) => `${count} selected ${count === 1 ? 'service' : 'services'}`,
      allAreas: 'All active areas',
      selectedAreas: (count) => `${count} selected ${count === 1 ? 'area' : 'areas'}`,
      emptyTitle: 'No promotional codes running today',
      emptyBody: 'Seasonal discounts and first-booking coupons appear here automatically when live campaigns start.',
    },
    testimonials: {
      eyebrow: '',
      title: 'Customer reviews',
      subtitle: '',
      emptyTitle: 'No reviews yet',
      emptyBody: 'Reviews from completed bookings appear here.',
      emptyAction: 'Browse services',
    },
    providerCta: {
      eyebrow: '',
      title: 'Work with BashaBondhu',
      body: 'Get local job requests, send quotes, and manage bookings in one place.',
      points: [
        'Choose your districts and services',
        'Review job details before accepting',
        'Build a verified rating history',
      ],
      primaryBtn: 'Provider workspace',
      secondaryBtn: 'How it works',
    },
    faq: {
      eyebrow: '',
      title: 'FAQ',
      subtitle: 'Common questions about booking and pricing.',
      contactLink: 'Contact support',
      items: [
        {
          q: 'How is pricing decided for a service?',
          a: 'Each service lists its pricing method clearly: fixed price, starting-from estimate, inspection required, or quotation required. For quotation-priced work, you review and approve the itemized total before the provider is confirmed.',
        },
        {
          q: 'Are service providers verified?',
          a: 'Yes. Provider accounts must pass document and administrative verification before they can appear publicly or accept bookings. Identity documents and private phone numbers are never shared publicly.',
        },
        {
          q: 'What if BashaBondhu is not active in my district yet?',
          a: 'You can check live status using the coverage map or division selector above. We only show bookable services inside locations marked active.',
        },
        {
          q: 'How do payments work?',
          a: 'Currently, cash-after-service confirmation is supported directly through the booking flow. Card and mobile-wallet options will appear only when gateway verification is fully active.',
        },
        {
          q: 'Do services come with a warranty?',
          a: 'Selected services include a warranty period with written terms shown directly on the service card before you book. Claims can be submitted from completed bookings within the active policy window.',
        },
        {
          q: 'Can I cancel or reschedule a booking?',
          a: 'Pending and confirmed bookings can be cancelled with a reason from your customer dashboard. Cancellation rules configured by platform operations apply.',
        },
      ],
    },
    footer: {
      aboutBlurb: 'Practical home and property maintenance connecting households across Bangladesh with verified technicians, written quotes, and clear service records.',
      quickLinks: 'Quick Links',
      supportLinks: 'Support',
      followUs: 'Follow Us',
      supportCenter: 'Support Center',
      contactTitle: 'Contact & Support',
      contactFallback: 'Support email and hotline will appear here once configured in platform settings.',
      contactModalTitle: 'Support Center',
      contactModalSub: 'Reach our team for booking help, area availability, or service issues.',
      helpCenter: 'Help Center',
      faqs: 'FAQ',
      terms: 'Terms & Conditions',
      privacy: 'Privacy Policy',
      cancellation: 'Cancellation Policy',
      rights: (year, brand) => `© ${year} ${brand}. All rights reserved.`,
      tagline: 'Together for a Better Home',
      legalEmpty: 'This policy has not been published yet in platform settings.',
    },
    mobileNav: {
      home: 'Home',
      services: 'Services',
      providers: 'Pros',
      account: 'Account',
    },
  },
  bn: {
    brandTagline: 'ঘরের সেবা এখন সহজ',
    nav: {
      home: 'হোম',
      services: 'সব সেবা',
      howItWorks: 'কীভাবে কাজ করে',
      professionals: 'দক্ষ টেকনিশিয়ান',
      becomeProvider: 'প্রোভাইডার হন',
      about: 'আমাদের সম্পর্কে',
      contact: 'যোগাযোগ',
      login: 'লগইন',
      register: 'রেজিস্টার',
      myAccount: 'অ্যাকাউন্ট',
      overview: 'ওভারভিউ',
      myBookings: 'আমার বুকিং',
      browseServices: 'সেবা দেখুন',
      signOut: 'সাইন আউট',
      notifications: 'নোটিফিকেশন',
      noNotifications: 'এই মুহূর্তে কোনো নতুন ঘোষণা নেই।',
      activeBookingsNote: (count) => `আপনার ${count}টি সক্রিয় বুকিং রয়েছে।`,
      chooseLocation: 'এলাকা বেছে নিন',
      allLocations: 'সব বিভাগ',
      langToggle: 'English',
      langAria: 'ভাষা ইংরেজিতে পরিবর্তন করুন',
      menuOpen: 'মেনু খুলুন',
      menuClose: 'মেনু বন্ধ করুন',
      drawerAccountGuest: 'বাসাবন্ধুতে স্বাগতম',
      drawerAccountGuestSub: 'সাইন ইন বা নতুন অ্যাকাউন্ট করুন',
      drawerAccountUser: 'আপনার অ্যাকাউন্ট',
      drawerBrowseLabel: 'ঘুরে দেখুন',
      drawerLocationLabel: 'সেবার এলাকা',
      drawerHelpTitle: 'বুকিংয়ে সাহায্য লাগবে?',
      drawerHelpBody: 'এলাকা কাভারেজ বা সময় নির্ধারণের জন্য আমাদের সাপোর্টে যোগাযোগ করুন।',
      drawerHelpAction: 'সাপোর্টে যোগাযোগ',
    },
    hero: {
      kicker: '',
      headline: 'নির্ভরযোগ্য',
      headlineAccent: 'হোম সার্ভিস',
      headlineLine2: 'সরাসরি আপনার দোরগোড়ায়।',
      subcopy: 'আপনার বাসার সব সেবার জন্য দ্রুত ও সহজে যাচাইকৃত টেকনিশিয়ান বুক করুন।',
      searchPlaceholder: 'কোন সেবা প্রয়োজন...',
      divisionPlaceholder: 'বিভাগ',
      districtPlaceholder: 'জেলা',
      searchBtn: 'খুঁজুন',
      searchingBtn: 'যাচাই হচ্ছে…',
      primaryCta: 'সেবা বুক করুন',
      divisionRequiredHint: 'সেবার প্রাপ্যতা জানতে একটি বিভাগ বেছে নিন।',
      quickLabel: 'জনপ্রিয়:',
      trustVerified: 'যাচাইকৃত টেকনিশিয়ান',
      trustTransparent: 'স্বচ্ছ মূল্য',
      trustSupport: 'স্থানীয় সাপোর্ট',
      photoCaptionTitle: '',
      photoCaptionSub: '',
    },
    categories: {
      eyebrow: 'সেবাসমূহ',
      title: 'জনপ্রিয় সেবার ক্যাটাগরি',
      subtitle: '',
      viewAll: 'সব সেবা',
      loading: 'ক্যাটাগরি লোড হচ্ছে…',
      error: 'সেবার ক্যাটাগরি লোড করা যায়নি। পরে আবার চেষ্টা করুন।',
      empty: 'এখনও কোনো সেবা ক্যাটাগরি প্রকাশিত হয়নি।',
    },
    searchResults: {
      eyebrow: 'এলাকা যাচাই',
      title: 'উপলব্ধ সেবাসমূহ',
      checking: 'আপনার এলাকার সেবার প্রাপ্যতা যাচাই হচ্ছে…',
      emptyMatch: 'এই অনুসন্ধানে কোনো সেবা পাওয়া যায়নি',
      emptyArea: 'এই এলাকায় এখনো বুকযোগ্য সেবা চালু হয়নি',
      emptySub: 'অন্য কীওয়ার্ড দিয়ে খুঁজুন বা অন্য জেলা বেছে নিন।',
      clearFilter: 'সার্চ মুছুন',
      priceOnRequest: 'কোটেশনের ভিত্তিতে মূল্য',
      fromPrice: (amount) => `শুরু ৳${amount} থেকে`,
      bookNow: 'বুক করুন',
      signInToBook: 'বুক করতে লগইন',
      warrantyBadge: (days) => (days ? `${days} দিনের ওয়ারেন্টি` : 'ওয়ারেন্টিযুক্ত'),
      minutes: (mins) => `~${mins} মিনিট`,
    },
    popularServices: {
      eyebrow: 'জনপ্রিয় সেবা',
      title: 'বাসা ও অফিসের জন্য বেশি বুক করা সেবা',
      subtitle: 'মূল্য নির্ধারণের ধরন ও ওয়ারেন্টি তথ্যসহ সরাসরি সার্ভিস ক্যাটালগ থেকে।',
      browseAll: 'সব সেবা দেখুন',
      empty: 'ক্যাটালগে সেবা প্রকাশ করা হলে এখানে দেখা যাবে।',
      emptySub: 'আপনার এলাকার কাভারেজ জানতে উপরের সার্চ ব্যবহার করুন।',
      fixedPrice: 'নির্ধারিত মূল্য',
      startingFrom: 'শুরুর মূল্য',
      quoteRequired: 'কোটেশন প্রয়োজন',
      inspectionRequired: 'আগে পরিদর্শন',
    },
    howItWorks: {
      eyebrow: 'কীভাবে কাজ করে',
      title: 'অনুরোধ থেকে রিভিউ পর্যন্ত ৭টি স্পষ্ট ধাপ',
      subtitle: 'কোনো লুকানো চার্জ নেই। টেকনিশিয়ান আসার আগেই আপনি মূল্য ও সময় অনুমোদন করবেন।',
      steps: [
        { title: 'সেবা বেছে নিন', text: 'ক্যাটাগরি দেখুন বা আপনার সমস্যাটি সার্চ করুন।' },
        { title: 'সমস্যার বিবরণ দিন', text: 'কাজের ধরন লিখুন যাতে টেকনিশিয়ান সঠিক সরঞ্জাম নিয়ে আসেন।' },
        { title: 'ঠিকানা ও সময় ঠিক করুন', text: 'আপনার ঠিকানা এবং সুবিধাজনক তারিখ ও সময় নির্বাচন করুন।' },
        { title: 'প্রোভাইডার বা কোটেশন পান', text: 'উপলব্ধ টেকনিশিয়ান বা বিস্তারিত কোটেশন তুলনা করুন।' },
        { title: 'বুকিং নিশ্চিত করুন', text: 'কাজের পরিসর, শর্ত ও মোট মূল্য দেখে চূড়ান্ত করুন।' },
        { title: 'পেশাদার সেবা গ্রহণ করুন', text: 'প্রয়োজনে কাজের ছবি ও অগ্রগতিসহ সেবাটি ট্র্যাক করুন।' },
        { title: 'অভিজ্ঞতা শেয়ার করুন', text: 'কাজ শেষে রিভিউ দিন যাতে অন্যরাও নিশ্চিন্তে সেবা নিতে পারেন।' },
      ],
    },
    professionals: {
      eyebrow: 'নির্বাচিত টেকনিশিয়ান',
      title: 'কাজের জন্য প্রস্তুত যাচাইকৃত দক্ষ কর্মী',
      subtitle: 'শুধুমাত্র অনুমোদিত প্রোভাইডার অ্যাকাউন্ট এখানে দেখা যায়। ব্যক্তিগত নথি ও নম্বর গোপন থাকে।',
      viewAll: 'সেবা খুঁজুন',
      verifiedBadge: 'যাচাইকৃত',
      newMember: 'নতুন যোগদান',
      ratingReviews: (rating, count) => `${rating} (${count}টি রিভিউ)`,
      noReviewsYet: 'এখনো রিভিউ নেই',
      jobsCompleted: (count) => `${count}টি কাজ সম্পন্ন`,
      serviceAreasLabel: 'এলাকা',
      skillsLabel: 'সাম্প্রতিক কাজ',
      memberSince: (label) => `যোগদান ${label}`,
      viewProfile: 'প্রোফাইল দেখুন',
      emptyTitle: 'যাচাইকৃত টেকনিশিয়ানরা যুক্ত হচ্ছেন',
      emptyBody: 'প্রোভাইডার অ্যাকাউন্ট যাচাই ও সেবার এলাকা সক্রিয় হলেই তাদের প্রোফাইল এখানে দেখা যাবে।',
      emptyAction: 'উপলব্ধ সেবা খুঁজুন',
      modalClose: 'প্রোফাইল বন্ধ করুন',
      modalAboutTitle: 'কাজের সারসংক্ষেপ',
      modalReviewsTitle: 'যাচাইকৃত গ্রাহক রিভিউ',
      modalNoReviews: 'এই প্রোভাইডারের এখনো কোনো প্রকাশিত রিভিউ নেই।',
      modalRequestService: 'সেবা বুক করুন',
      modalVerifiedNote: 'বাসাবন্ধু অপারেশনস টিম দ্বারা পরিচয় ও অ্যাকাউন্ট যাচাইকৃত।',
      modalError: 'এই মুহূর্তে প্রোফাইলটি লোড করা যায়নি।',
      modalLoading: 'প্রোফাইল লোড হচ্ছে…',
    },
    whyUs: {
      eyebrow: 'কেন বাসাবন্ধু',
      title: 'কেন বাসাবন্ধু বেছে নেবেন?',
      subtitle: 'প্রতিটি বুকিংয়ে কাজের বিবরণ, মূল্য, অগ্রগতি ও নথি একসাথে থাকে।',
      learnMore: 'আরও জানুন',
      items: [
        { title: 'যাচাইকৃত পেশাদার', text: 'কাজ পাওয়ার আগে প্রতিটি প্রোভাইডার পরিচয় যাচাই সম্পন্ন করেন।' },
        { title: 'নিরাপদ পেমেন্ট অপশন', text: 'স্পষ্ট লেনদেন রেকর্ডসহ কাজ শেষে পেমেন্ট করার সুবিধা।' },
        { title: 'স্বচ্ছ মূল্য নির্ধারণ', text: 'নিশ্চিত করার আগেই নির্ধারিত দর বা লিখিত কোটেশন দেখুন।' },
        { title: 'কাস্টমার সাপোর্ট', text: 'সময় পরিবর্তন, অভিযোগ বা যেকোনো প্রশ্নে আমাদের সহায়তা।' },
        { title: 'সহজ বুকিং', text: 'মাত্র কয়েকটি ধাপে সেবা, ঠিকানা ও সময় নির্বাচন করুন।' },
        { title: 'কাজের প্রমাণ', text: 'কাজের আগে ও পরের নথি যেকোনো প্রশ্ন সমাধানে সাহায্য করে।' },
        { title: 'সার্ভিস ট্র্যাকিং', text: 'অ্যাসাইনমেন্ট থেকে শুরু করে কাজ শেষ হওয়া পর্যন্ত প্রতিটি আপডেট দেখুন।' },
        { title: 'প্রযোজ্য ক্ষেত্রে ওয়ারেন্টি', text: 'যোগ্য সেবার ওয়ারেন্টি মেয়াদ ও শর্ত বুকিংয়ের আগেই স্পষ্ট থাকে।' },
      ],
    },
    coverage: {
      eyebrow: 'সার্ভিস কাভারেজ ম্যাপ',
      title: 'বাংলাদেশ জুড়ে বিশ্বস্ত সেবা',
      subtitle: 'সক্রিয় জেলা ও উপলব্ধ টেকনিশিয়ান দেখতে ম্যাপের যেকোনো বিভাগে ক্লিক করুন।',
      legendActive: 'চালু আছে',
      legendSoon: 'শীঘ্রই আসছে',
      legendPlanned: 'এখনো চালু হয়নি',
      activeStatus: 'চালু',
      soonStatus: 'শীঘ্রই আসছে',
      plannedStatus: 'পরবর্তীতে সম্প্রসারণ',
      districtsCovered: (active, total) => total > 0 ? `${total}টির মধ্যে ${active}টি জেলা সক্রিয়` : 'বিভাগভিত্তিক অবস্থা',
      providersCount: (count) => `${count} জন উপলব্ধ প্রোভাইডার`,
      checkAreaBtn: 'এখানকার সেবা দেখুন',
      selectHint: 'কাভারেজ দেখতে একটি বিভাগ বেছে নিন।',
      empty: 'লোকেশন কাভারেজ তথ্য সাজানো হচ্ছে।',
    },
    promos: {
      eyebrow: 'বিশেষ অফার',
      title: 'চলমান অফার ও কুপন',
      subtitle: 'আমাদের প্রমোশন সিস্টেমে থাকা বর্তমান সক্রিয় অফারসমূহ।',
      copyCode: 'কোড কপি করুন',
      copied: 'কপি হয়েছে!',
      useCode: 'কোড:',
      bookNow: 'বুক করুন',
      fallbackHeadline: 'যাচাইকৃত প্রো বুক করুন',
      fallbackAccent: 'দ্রুত ও সহজে!',
      fallbackSub: 'স্বচ্ছ মূল্য, ট্র্যাকিং ও ওয়ারেন্টি সহায়তা।',
      minOrder: (amount) => `সর্বনিম্ন বুকিং ৳${amount}`,
      validUntil: (date) => `মেয়াদ ${date} পর্যন্ত`,
      allServices: 'সব যোগ্য সেবা',
      selectedServices: (count) => `${count}টি নির্ধারিত সেবা`,
      allAreas: 'সব সক্রিয় এলাকা',
      selectedAreas: (count) => `${count}টি নির্ধারিত এলাকা`,
      emptyTitle: 'আজ কোনো কুপন চালু নেই',
      emptyBody: 'নতুন ক্যাম্পেইন শুরু হলে ডিসকাউন্ট ও প্রমো কোড এখানে স্বয়ংক্রিয়ভাবে দেখা যাবে।',
    },
    testimonials: {
      eyebrow: 'গ্রাহকের মতামত',
      title: 'কাজ শেষে গ্রাহকরা যা বলছেন',
      subtitle: 'সম্পন্ন হওয়া প্রকৃত বুকিং থেকে প্রকাশিত রেটিং ও মতামত।',
      emptyTitle: 'গ্রাহকদের রিভিউ এখানে দেখা যাবে',
      emptyBody: 'আমরা শুধুমাত্র প্রকৃত সম্পন্ন বুকিংয়ের মতামত প্রকাশ করি—কোনো বানানো রিভিউ নয়।',
      emptyAction: 'সেবা দেখুন',
    },
    providerCta: {
      eyebrow: 'প্রোভাইডার হন',
      title: 'হাতের কাজে দক্ষ? বাসাবন্ধুর সাথে নিয়মিত কাজ পান।',
      body: 'আপনার নিজস্ব এলাকায় যাচাইকৃত গ্রাহকের অনুরোধ গ্রহণ করুন, লিখিত কোটেশন পাঠান এবং কাজের রেকর্ড গুছিয়ে রাখুন।',
      points: [
        'নিজের পছন্দমতো জেলা ও সেবার ধরন বেছে নিন',
        'কাজ গ্রহণ বা কোটেশনের আগে সম্পূর্ণ বিবরণ দেখুন',
        'প্রকৃত গ্রাহক রেটিংয়ে নিজের সুনাম গড়ে তুলুন',
      ],
      primaryBtn: 'প্রোভাইডার ওয়ার্কস্পেসে যান',
      secondaryBtn: 'কীভাবে কাজ করে জানুন',
    },
    faq: {
      eyebrow: 'সাধারণ প্রশ্নোত্তর',
      title: 'বুকিংয়ের আগে জরুরি প্রশ্নের উত্তর',
      subtitle: 'কোনো নির্দিষ্ট কাজ বা এলাকা সম্পর্কে আরও কিছু জানতে চান?',
      contactLink: 'যোগাযোগের তথ্য দেখুন',
      items: [
        {
          q: 'সেবার মূল্য কীভাবে নির্ধারিত হয়?',
          a: 'প্রতিটি সেবার মূল্য নির্ধারণের ধরন স্পষ্টভাবে লেখা থাকে—নির্ধারিত মূল্য, শুরুর আনুমানিক মূল্য, পরিদর্শন প্রয়োজন অথবা কোটেশন প্রয়োজন। কোটেশনভিত্তিক কাজে আপনার অনুমোদনের পরেই প্রোভাইডার নিশ্চিত করা হয়।',
        },
        {
          q: 'সার্ভিস প্রোভাইডাররা কি যাচাইকৃত?',
          a: 'হ্যাঁ। কোনো প্রোভাইডার প্রকাশ্যে তালিকাভুক্ত হওয়ার বা কাজ নেওয়ার আগে পরিচয় ও অ্যাকাউন্ট যাচাই সম্পন্ন করতে হয়। ব্যক্তিগত নথি ও ফোন নম্বর কখনোই প্রকাশ করা হয় না।',
        },
        {
          q: 'আমার জেলায় এখনো বাসাবন্ধু না থাকলে?',
          a: 'উপরের কাভারেজ ম্যাপ বা বিভাগ সিলেক্টর থেকে লাইভ অবস্থা দেখতে পারবেন। শুধুমাত্র সক্রিয় এলাকাগুলোতেই বুকিং নেওয়া হয়।',
        },
        {
          q: 'পেমেন্ট কীভাবে করতে হয়?',
          a: 'বর্তমানে কাজ শেষে ক্যাশ-আফটার-সার্ভিস নিশ্চিতকরণ চালু আছে। পেমেন্ট গেটওয়ে পুরোপুরি চালু হলে কার্ড ও মোবাইল ব্যাংকিং যুক্ত হবে।',
        },
        {
          q: 'সেবায় কি ওয়ারেন্টি পাওয়া যায়?',
          a: 'নির্বাচিত সেবায় ওয়ারেন্টি থাকে এবং তার মেয়াদ ও শর্ত বুকিংয়ের আগেই কার্ডে লেখা থাকে। নির্ধারিত সময়ের মধ্যে সম্পন্ন বুকিং থেকে দাবি জানানো যাবে।',
        },
        {
          q: 'বুকিং বাতিল করা যাবে কি?',
          a: 'পেন্ডিং ও কনফার্মড বুকিং আপনার ড্যাশবোর্ড থেকে কারণ উল্লেখ করে বাতিল করতে পারবেন। প্ল্যাটফর্মের নির্ধারিত নীতিমালা প্রযোজ্য হবে।',
        },
      ],
    },
    footer: {
      aboutBlurb: 'বাংলাদেশের বাসা ও অফিসের নির্ভরযোগ্য রক্ষণাবেক্ষণের জন্য যাচাইকৃত টেকনিশিয়ান, লিখিত কোটেশন ও স্বচ্ছ সেবার রেকর্ড।',
      quickLinks: 'দ্রুত লিংক',
      supportLinks: 'সাপোর্ট',
      followUs: 'অনুসরণ করুন',
      supportCenter: 'সাপোর্ট সেন্টার',
      contactTitle: 'যোগাযোগ ও সাপোর্ট',
      contactFallback: 'প্ল্যাটফর্ম সেটিংসে যুক্ত করা হলে সাপোর্ট ইমেইল ও হটলাইন এখানে দেখা যাবে।',
      contactModalTitle: 'সাপোর্ট সেন্টার',
      contactModalSub: 'বুকিং, এলাকার কাভারেজ বা যেকোনো সহায়তার জন্য আমাদের সাথে যোগাযোগ করুন।',
      helpCenter: 'হেল্প সেন্টার',
      faqs: 'প্রশ্নোত্তর',
      terms: 'শর্তাবলী',
      privacy: 'গোপনীয়তা নীতি',
      cancellation: 'বাতিল নীতি',
      rights: (year, brand) => `© ${year} ${brand}। সর্বস্বত্ব সংরক্ষিত।`,
      tagline: 'একসাথে একটি সুন্দর ঘরের জন্য',
      legalEmpty: 'প্ল্যাটফর্ম সেটিংসে এই নীতিমালাটি এখনো প্রকাশ করা হয়নি।',
    },
    mobileNav: {
      home: 'হোম',
      services: 'সেবা',
      providers: 'টেকনিশিয়ান',
      account: 'অ্যাকাউন্ট',
    },
  },
}
