import type {
  BusinessSettings,
  DemoTestimonial,
  DiagnosticService,
  GalleryCategory,
  GalleryItem,
  ServiceCategory,
} from '../types';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'dinanath8899kumar@gmail.com';

export const GENERATED_IMAGES = {
  heroMri: '/src/assets/images/hero_mri_suite_1795715262017.jpg',
  ctScanner: '/src/assets/images/equipment_ct_scanner_1795715261836.jpg',
  ultrasound: '/src/assets/images/equipment_ultrasound_1795715261876.jpg',
  pathologyLab: '/src/assets/images/equipment_pathology_lab_1795715262200.jpg',
  clinicReception: '/src/assets/images/clinic_reception_interior_1795715262809.jpg',
} as const;

export const SERVICE_CATEGORIES: {
  name: ServiceCategory;
  shortLabel: string;
  summary: string;
  imageUrl: string;
}[] = [
  {
    name: 'MRI Scan',
    shortLabel: 'MRI Scan',
    summary: 'High-field magnetic resonance imaging for neurological, spinal, and musculoskeletal evaluations.',
    imageUrl: GENERATED_IMAGES.heroMri,
  },
  {
    name: 'CT Scan',
    shortLabel: 'CT Scan',
    summary: 'Cross-sectional computed tomography imaging for brain, chest, abdomen, and sinus studies.',
    imageUrl: GENERATED_IMAGES.ctScanner,
  },
  {
    name: 'Ultrasound',
    shortLabel: 'Ultrasound',
    summary: 'Radiation-free diagnostic sonography and Colour Doppler vascular examinations.',
    imageUrl: GENERATED_IMAGES.ultrasound,
  },
  {
    name: 'Digital X-Ray',
    shortLabel: 'Digital X-Ray',
    summary: 'Fast, low-dose digital radiography for chest, orthopaedic, and spinal assessments.',
    imageUrl: GENERATED_IMAGES.ctScanner,
  },
  {
    name: 'Pathology',
    shortLabel: 'Pathology & Blood Tests',
    summary: 'Automated haematology, biochemistry, endocrine, and routine blood profile testing.',
    imageUrl: GENERATED_IMAGES.pathologyLab,
  },
  {
    name: 'Cardiac Diagnostics',
    shortLabel: 'Cardiac Diagnostics',
    summary: 'Non-invasive cardiac rhythm, echocardiographic, and stress testing evaluations.',
    imageUrl: GENERATED_IMAGES.ultrasound,
  },
];

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Clinic Interior',
  'MRI Equipment',
  'CT Scan Equipment',
  'Ultrasound',
  'X-Ray',
  'Pathology Laboratory',
  'Healthcare Team',
];

export const PRICE_DISCLAIMER =
  'Displayed prices are indicative demo prices and may vary. Please confirm the final price with the centre before booking.';

export const DEFAULT_WHATSAPP_BOOKING_TEMPLATE = `NEW APPOINTMENT REQUEST

Business: [BUSINESS_NAME]

Booking ID: [BOOKING_ID]

Customer Name: [NAME]

Phone: [PHONE]

Test: [TEST_NAME]

Date: [DATE]

Time: [TIME]

Status: [STATUS]`;

export const DEFAULT_WHATSAPP_CONFIRMATION_TEMPLATE = `APPOINTMENT UPDATE — [BUSINESS_NAME]

Hello [NAME],

Your appointment request ([BOOKING_ID]) for [TEST_NAME] on [DATE] at [TIME] is now: [STATUS].

Location: [ADDRESS]
For assistance, call [PHONE_CLINIC].`;

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  businessName: 'GOOD SCAN IMAGING',
  tagline: 'Advanced Diagnostics. Accurate Insights. Better Healthcare.',
  logoUrl: '',
  phone: '+91 98000 00000 (Demo)',
  whatsappCountryCode: '91',
  whatsappNumber: '9800000000',
  whatsappBookingTemplate: DEFAULT_WHATSAPP_BOOKING_TEMPLATE,
  whatsappConfirmationTemplate: DEFAULT_WHATSAPP_CONFIRMATION_TEMPLATE,
  email: 'appointments@goodscanimaging-demo.example',
  address: 'Sample Diagnostic Complex, Plot 42, Health District Avenue, Bengaluru, Karnataka 560001 (Demo Location)',
  openingHours: 'Mon – Sat: 7:00 AM – 8:30 PM · Sun: 8:00 AM – 2:00 PM (Demo Hours)',
  googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=12.9716,77.5946',
  googleBusinessProfileUrl: 'https://www.google.com/maps/search/?api=1&query=12.9716,77.5946',
  googleReviewUrl: 'https://www.google.com/maps/search/?api=1&query=12.9716,77.5946',
  mapLat: 12.9716,
  mapLng: 77.5946,
  primaryColor: '#102C54',
  accentColor: '#1677D2',
  availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  timeSlots: [
    '07:30 AM',
    '08:30 AM',
    '09:30 AM',
    '10:30 AM',
    '11:30 AM',
    '12:30 PM',
    '02:30 PM',
    '04:00 PM',
    '05:30 PM',
    '07:00 PM',
  ],
  bookingLeadTimeHours: 2,
  branches: ['Main Diagnostic Centre (Demo)', 'North Collection Wing (Demo)'],
  socialLinks: {
    facebook: 'https://facebook.com',
    instagram: 'https://instagram.com',
    linkedin: 'https://linkedin.com',
    youtube: 'https://youtube.com',
  },
  trustStripItems: [
    'Modern Diagnostic Suites (Demo)',
    'Online Appointment Requests',
    'Indicative Transparent Pricing',
    'Patient-Focused Care Workflow',
  ],
};

export const DEFAULT_SERVICES: DiagnosticService[] = [
  // CATEGORY 1 — MRI SCAN
  {
    id: 'mri-brain',
    name: 'MRI Brain',
    category: 'MRI Scan',
    description:
      'Detailed magnetic resonance imaging of brain structures and surrounding soft tissues to assist physicians with neurological assessment.',
    price: 3500,
    imageUrl: GENERATED_IMAGES.heroMri,
    estimatedDuration: '30 – 45 mins',
    preparationInfo:
      'Remove all metallic items, watches, and jewellery prior to the scan. Inform the technologist about implants or pacemakers. Confirm specific instructions with the centre.',
    homeCollectionEligible: false,
    featured: true,
    active: true,
  },
  {
    id: 'mri-spine',
    name: 'MRI Spine',
    category: 'MRI Scan',
    description:
      'Focused high-resolution MRI scan of a targeted spinal segment (cervical, thoracic, or lumbar) to evaluate discs, nerves, and vertebral alignment.',
    price: 4500,
    imageUrl: GENERATED_IMAGES.heroMri,
    estimatedDuration: '30 – 45 mins',
    preparationInfo:
      'Wear comfortable non-metallic clothing and bring prior imaging films if available. Please confirm preparation details with the diagnostic centre.',
    homeCollectionEligible: false,
    featured: true,
    active: true,
  },
  {
    id: 'mri-knee',
    name: 'MRI Knee',
    category: 'MRI Scan',
    description:
      'Non-invasive joint imaging of knee ligaments, menisci, cartilage, and bone marrow without ionising radiation.',
    price: 3500,
    imageUrl: GENERATED_IMAGES.heroMri,
    estimatedDuration: '30 mins',
    preparationInfo:
      'No fasting usually required for non-contrast studies. Remove metallic accessories before entering the MRI suite.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: 'mri-shoulder',
    name: 'MRI Shoulder',
    category: 'MRI Scan',
    description:
      'Detailed soft-tissue evaluation of the rotator cuff tendons, labrum, and shoulder joint capsule.',
    price: 3500,
    imageUrl: GENERATED_IMAGES.heroMri,
    estimatedDuration: '30 mins',
    preparationInfo:
      'Remove all metal jewellery and inform staff of prior joint surgeries or metallic implants.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: 'mri-whole-spine',
    name: 'MRI Whole Spine',
    category: 'MRI Scan',
    description:
      'Comprehensive magnetic resonance screening covering the cervical, dorsal, and lumbosacral spine in one coordinated study.',
    price: 7000,
    imageUrl: GENERATED_IMAGES.heroMri,
    estimatedDuration: '45 – 60 mins',
    preparationInfo:
      'Arrive 15 minutes early for MRI safety screening. Confirm contrast requirements, if any, with your referring doctor.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },

  // CATEGORY 2 — CT SCAN
  {
    id: 'ct-brain',
    name: 'CT Brain',
    category: 'CT Scan',
    description:
      'Rapid cross-sectional computed tomography imaging of the cranial cavity and brain parenchyma.',
    price: 2000,
    imageUrl: GENERATED_IMAGES.ctScanner,
    estimatedDuration: '10 – 15 mins',
    preparationInfo:
      'Minimal preparation for plain CT. If contrast is advised by your physician, confirm fasting and renal test guidance with the centre.',
    homeCollectionEligible: false,
    featured: true,
    active: true,
  },
  {
    id: 'ct-chest',
    name: 'CT Chest',
    category: 'CT Scan',
    description:
      'Detailed cross-sectional imaging of the lungs, airways, mediastinum, and thoracic cage.',
    price: 3000,
    imageUrl: GENERATED_IMAGES.ctScanner,
    estimatedDuration: '15 mins',
    preparationInfo:
      'Bring your physician referral and any previous chest X-ray or CT reports for comparison.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: 'ct-abdomen',
    name: 'CT Abdomen',
    category: 'CT Scan',
    description:
      'Multi-slice diagnostic CT scan assessing abdominal organs including liver, pancreas, kidneys, and bowel structures.',
    price: 4000,
    imageUrl: GENERATED_IMAGES.ctScanner,
    estimatedDuration: '20 – 30 mins',
    preparationInfo:
      'Fasting of 4–6 hours may be advised if contrast is required. Please verify exact instructions with the centre when confirming your slot.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: 'hrct-chest',
    name: 'HRCT Chest',
    category: 'CT Scan',
    description:
      'High-Resolution Computed Tomography providing thin-slice detail of lung tissue and interstitial patterns.',
    price: 3500,
    imageUrl: GENERATED_IMAGES.ctScanner,
    estimatedDuration: '15 mins',
    preparationInfo:
      'No fasting required for routine plain HRCT. Wear loose clothing without metal fasteners around the chest.',
    homeCollectionEligible: false,
    featured: true,
    active: true,
  },
  {
    id: 'ct-pns',
    name: 'CT PNS',
    category: 'CT Scan',
    description:
      'Focused paranasal sinus CT imaging to visualise sinus cavities, nasal septum, and drainage pathways.',
    price: 2500,
    imageUrl: GENERATED_IMAGES.ctScanner,
    estimatedDuration: '10 – 15 mins',
    preparationInfo:
      'Remove earrings, spectacles, and hairpins prior to the scan.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },

  // CATEGORY 3 — ULTRASOUND
  {
    id: 'usg-whole-abdomen',
    name: 'Ultrasound Whole Abdomen',
    category: 'Ultrasound',
    description:
      'Comprehensive radiation-free sonographic evaluation of abdominal and pelvic organs.',
    price: 1200,
    imageUrl: GENERATED_IMAGES.ultrasound,
    estimatedDuration: '20 mins',
    preparationInfo:
      'Typical preparation involves fasting for 6 hours and maintaining a comfortably full bladder. Confirm exact preparation with the centre.',
    homeCollectionEligible: false,
    featured: true,
    active: true,
  },
  {
    id: 'usg-pelvis',
    name: 'Ultrasound Pelvis',
    category: 'Ultrasound',
    description:
      'Targeted diagnostic ultrasound examination of pelvic organs for clinical evaluation.',
    price: 1000,
    imageUrl: GENERATED_IMAGES.ultrasound,
    estimatedDuration: '15 – 20 mins',
    preparationInfo:
      'A full urinary bladder is typically advised for transabdominal pelvic scans. Confirm instructions when booking.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: 'usg-kub',
    name: 'Ultrasound KUB',
    category: 'Ultrasound',
    description:
      'Dedicated ultrasound evaluation of the Kidneys, Ureters, and Urinary Bladder.',
    price: 1200,
    imageUrl: GENERATED_IMAGES.ultrasound,
    estimatedDuration: '15 – 20 mins',
    preparationInfo:
      'Drink adequate water 45–60 minutes prior to the appointment unless instructed otherwise by your doctor.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: 'colour-doppler',
    name: 'Colour Doppler',
    category: 'Ultrasound',
    description:
      'Specialised ultrasound study evaluating blood flow direction and velocity in arteries and veins.',
    price: 2000,
    imageUrl: GENERATED_IMAGES.ultrasound,
    estimatedDuration: '25 – 30 mins',
    preparationInfo:
      'Preparation depends on the body region being scanned. Please confirm with our reception team.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: 'obstetric-ultrasound',
    name: 'Obstetric Ultrasound',
    category: 'Ultrasound',
    description:
      'Maternal-foetal sonographic assessment conducted in accordance with applicable statutory diagnostic protocols.',
    price: 1500,
    imageUrl: GENERATED_IMAGES.ultrasound,
    estimatedDuration: '20 – 30 mins',
    preparationInfo:
      'Please carry valid government photo ID and your obstetrician’s referral slip as required by clinic protocol.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },

  // CATEGORY 4 — DIGITAL X-RAY
  {
    id: 'chest-xray',
    name: 'Chest X-Ray',
    category: 'Digital X-Ray',
    description:
      'Standard digital chest radiograph for pulmonary and thoracic screening with clear digital output.',
    price: 500,
    imageUrl: GENERATED_IMAGES.ctScanner,
    estimatedDuration: '10 mins',
    preparationInfo:
      'No special preparation required. Inform the technologist if you are or might be pregnant.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: 'digital-xray',
    name: 'Digital X-Ray',
    category: 'Digital X-Ray',
    description:
      'Single-view digital radiograph for extremity, joint, or routine diagnostic assessment.',
    price: 400,
    imageUrl: GENERATED_IMAGES.ctScanner,
    estimatedDuration: '10 mins',
    preparationInfo:
      'Remove metallic objects near the area being imaged. Bring your physician prescription.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: 'spine-xray',
    name: 'Spine X-Ray',
    category: 'Digital X-Ray',
    description:
      'Digital radiographic views of the requested spinal region to assess bony alignment and posture.',
    price: 800,
    imageUrl: GENERATED_IMAGES.ctScanner,
    estimatedDuration: '10 – 15 mins',
    preparationInfo:
      'Wear comfortable clothing without metallic zippers or buttons along the spine.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: 'knee-xray',
    name: 'Knee X-Ray',
    category: 'Digital X-Ray',
    description:
      'Digital orthopaedic views of the knee joint to assess joint space and bone structure.',
    price: 500,
    imageUrl: GENERATED_IMAGES.ctScanner,
    estimatedDuration: '10 mins',
    preparationInfo:
      'No special preparation required. Wear loose trousers or shorts for comfort.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },

  // CATEGORY 5 — PATHOLOGY
  {
    id: 'cbc',
    name: 'CBC',
    category: 'Pathology',
    description:
      'Complete Blood Count evaluating red blood cells, white blood cells, haemoglobin, and platelet parameters.',
    price: 350,
    imageUrl: GENERATED_IMAGES.pathologyLab,
    estimatedDuration: '10 mins (Sample Collection)',
    preparationInfo: 'No fasting required for a standalone CBC test.',
    homeCollectionEligible: true,
    featured: true,
    active: true,
  },
  {
    id: 'thyroid-profile',
    name: 'Thyroid Profile',
    category: 'Pathology',
    description:
      'Endocrine blood panel measuring T3, T4, and TSH levels to support thyroid evaluation.',
    price: 600,
    imageUrl: GENERATED_IMAGES.pathologyLab,
    estimatedDuration: '10 mins (Sample Collection)',
    preparationInfo:
      'Morning sample is often preferred; follow your doctor’s advice regarding thyroid medication timing.',
    homeCollectionEligible: true,
    featured: true,
    active: true,
  },
  {
    id: 'lipid-profile',
    name: 'Lipid Profile',
    category: 'Pathology',
    description:
      'Blood panel measuring total cholesterol, HDL, LDL, and triglycerides for cardiovascular risk screening.',
    price: 700,
    imageUrl: GENERATED_IMAGES.pathologyLab,
    estimatedDuration: '10 mins (Sample Collection)',
    preparationInfo: 'Overnight fasting of 9–12 hours (water permitted) is commonly recommended.',
    homeCollectionEligible: true,
    featured: false,
    active: true,
  },
  {
    id: 'liver-function-test',
    name: 'Liver Function Test',
    category: 'Pathology',
    description:
      'Biochemistry panel assessing liver enzymes, bilirubin, and serum proteins.',
    price: 700,
    imageUrl: GENERATED_IMAGES.pathologyLab,
    estimatedDuration: '10 mins (Sample Collection)',
    preparationInfo: 'Confirm fasting guidance with the lab if combined with other blood panels.',
    homeCollectionEligible: true,
    featured: false,
    active: true,
  },
  {
    id: 'kidney-function-test',
    name: 'Kidney Function Test',
    category: 'Pathology',
    description:
      'Renal biochemistry panel measuring creatinine, urea, uric acid, and electrolytes.',
    price: 600,
    imageUrl: GENERATED_IMAGES.pathologyLab,
    estimatedDuration: '10 mins (Sample Collection)',
    preparationInfo: 'Stay normally hydrated; confirm specific instructions with the centre.',
    homeCollectionEligible: true,
    featured: false,
    active: true,
  },
  {
    id: 'hba1c',
    name: 'HbA1c',
    category: 'Pathology',
    description:
      'Glycated haemoglobin test reflecting average blood glucose levels over the preceding 2 to 3 months.',
    price: 500,
    imageUrl: GENERATED_IMAGES.pathologyLab,
    estimatedDuration: '10 mins (Sample Collection)',
    preparationInfo: 'No fasting required for HbA1c testing.',
    homeCollectionEligible: true,
    featured: false,
    active: true,
  },
  {
    id: 'vitamin-d',
    name: 'Vitamin D',
    category: 'Pathology',
    description:
      '25-Hydroxy Vitamin D blood assay to check Vitamin D status for bone and general wellness.',
    price: 1200,
    imageUrl: GENERATED_IMAGES.pathologyLab,
    estimatedDuration: '10 mins (Sample Collection)',
    preparationInfo: 'No fasting required unless paired with fasting panels.',
    homeCollectionEligible: true,
    featured: false,
    active: true,
  },
  {
    id: 'blood-sugar',
    name: 'Blood Sugar',
    category: 'Pathology',
    description:
      'Fasting, post-prandial, or random plasma glucose measurement as advised by your physician.',
    price: 100,
    imageUrl: GENERATED_IMAGES.pathologyLab,
    estimatedDuration: '10 mins (Sample Collection)',
    preparationInfo:
      'For Fasting Blood Sugar, fast 8–10 hours overnight. For Post-Prandial, arrive 2 hours after a meal.',
    homeCollectionEligible: true,
    featured: false,
    active: true,
  },

  // CATEGORY 6 — CARDIAC DIAGNOSTICS
  {
    id: 'ecg',
    name: 'ECG',
    category: 'Cardiac Diagnostics',
    description:
      '12-lead resting electrocardiogram recording electrical activity of the heart.',
    price: 300,
    imageUrl: GENERATED_IMAGES.ultrasound,
    estimatedDuration: '10 mins',
    preparationInfo:
      'Avoid applying lotions or oils to the chest before the test so electrode pads adhere cleanly.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
  {
    id: '2d-echo',
    name: '2D Echo',
    category: 'Cardiac Diagnostics',
    description:
      'Two-dimensional transthoracic echocardiogram with Doppler evaluation of heart chambers and valves.',
    price: 2000,
    imageUrl: GENERATED_IMAGES.ultrasound,
    estimatedDuration: '20 – 30 mins',
    preparationInfo: 'No fasting required. Carry previous cardiac notes or ECGs if available.',
    homeCollectionEligible: false,
    featured: true,
    active: true,
  },
  {
    id: 'tmt',
    name: 'TMT',
    category: 'Cardiac Diagnostics',
    description:
      'Treadmill Stress Test monitoring heart rhythm and blood pressure response during supervised exercise.',
    price: 1500,
    imageUrl: GENERATED_IMAGES.ultrasound,
    estimatedDuration: '30 – 45 mins',
    preparationInfo:
      'Wear comfortable athletic shoes and light clothing. Avoid heavy meals 2–3 hours prior and confirm medication instructions with your cardiologist.',
    homeCollectionEligible: false,
    featured: false,
    active: true,
  },
];

export const DEFAULT_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-reception-01',
    title: 'Main Patient Reception Lounge',
    caption: 'Illustrative demo image of a calm, sunlit diagnostic centre reception and waiting area.',
    category: 'Clinic Interior',
    mediaType: 'image',
    mediaUrl: GENERATED_IMAGES.clinicReception,
    isIllustrativeDemo: true,
  },
  {
    id: 'gal-mri-01',
    title: 'Modern MRI Diagnostic Suite',
    caption: 'Illustrative demo image of a dedicated MRI scanning bay with adjacent technologist observation window.',
    category: 'MRI Equipment',
    mediaType: 'image',
    mediaUrl: GENERATED_IMAGES.heroMri,
    isIllustrativeDemo: true,
  },
  {
    id: 'gal-ct-01',
    title: 'Multi-Slice CT Scanning Room',
    caption: 'Illustrative demo image showcasing a spacious computed tomography suite and control console.',
    category: 'CT Scan Equipment',
    mediaType: 'image',
    mediaUrl: GENERATED_IMAGES.ctScanner,
    isIllustrativeDemo: true,
  },
  {
    id: 'gal-usg-01',
    title: 'Ultrasound & Doppler Consultation Suite',
    caption: 'Illustrative demo image of a private sonography room designed for patient comfort.',
    category: 'Ultrasound',
    mediaType: 'image',
    mediaUrl: GENERATED_IMAGES.ultrasound,
    isIllustrativeDemo: true,
  },
  {
    id: 'gal-lab-01',
    title: 'Automated Clinical Pathology Laboratory',
    caption: 'Illustrative demo image of an automated haematology and biochemistry workstation.',
    category: 'Pathology Laboratory',
    mediaType: 'image',
    mediaUrl: GENERATED_IMAGES.pathologyLab,
    isIllustrativeDemo: true,
  },
  {
    id: 'gal-xray-01',
    title: 'Digital Radiography & Imaging Bay',
    caption: 'Illustrative demo image representing clean, structured clinical imaging infrastructure.',
    category: 'X-Ray',
    mediaType: 'image',
    mediaUrl: GENERATED_IMAGES.ctScanner,
    isIllustrativeDemo: true,
  },
];

export const SAMPLE_DEMO_TESTIMONIALS: DemoTestimonial[] = [
  {
    id: 'demo-t1',
    author: 'Sample Patient A (Demo Entry)',
    context: 'MRI Spine Booking · Illustrative Feedback',
    serviceUsed: 'MRI Spine',
    quote:
      'Booking my scan slot online took less than two minutes, and the reception team confirmed my timing and preparation checklist clearly via WhatsApp.',
  },
  {
    id: 'demo-t2',
    author: 'Sample Patient B (Demo Entry)',
    context: 'Pathology Panel · Illustrative Feedback',
    serviceUsed: 'Thyroid Profile & CBC',
    quote:
      'Seeing indicative prices upfront and choosing a morning home sample collection window made routine blood work straightforward for my parents.',
  },
  {
    id: 'demo-t3',
    author: 'Sample Patient C (Demo Entry)',
    context: 'Ultrasound Visit · Illustrative Feedback',
    serviceUsed: 'Ultrasound Whole Abdomen',
    quote:
      'The waiting lounge felt calm and well-organised, and I could track my appointment status directly from my patient dashboard.',
  },
];
