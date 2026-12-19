import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding VendorConnect SQLite database...');

  const adminPasswordHash = await bcrypt.hash('Admin@12345', 10);
  const vendorPasswordHash = await bcrypt.hash('Vendor@12345', 10);
  const customerPasswordHash = await bcrypt.hash('Customer@12345', 10);

  // 1. Admin User (idempotent)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@vendorconnect.local' },
    update: {},
    create: {
      name: 'Marketplace Admin',
      email: 'admin@vendorconnect.local',
      passwordHash: adminPasswordHash,
      phone: '+91-9000000001',
      role: 'ADMIN',
      language: 'en',
      isActive: true,
    },
  });

  // 2. Categories (6 categories)
  const categoryData = [
    {
      name: 'Vegetables',
      slug: 'vegetables',
      nameKn: 'ತರಕಾರಿಗಳು',
      description: 'Farm-fresh daily vegetables and leafy greens',
      icon: 'carrot',
    },
    {
      name: 'Fruits',
      slug: 'fruits',
      nameKn: 'ಹಣ್ಣುಗಳು',
      description: 'Seasonal local and orchard-fresh fruits',
      icon: 'apple',
    },
    {
      name: 'Dairy',
      slug: 'dairy',
      nameKn: 'ಹಾಲಿನ ಉತ್ಪನ್ನಗಳು',
      description: 'Fresh milk, curd, paneer, ghee, and butter',
      icon: 'milk',
    },
    {
      name: 'Grains & Pulses',
      slug: 'grains-pulses',
      nameKn: 'ಧಾನ್ಯಗಳು ಮತ್ತು ಬೇಳೆಗಳು',
      description: 'Rice, ragi, wheat, dals, and millets',
      icon: 'wheat',
    },
    {
      name: 'Bakery & Snacks',
      slug: 'bakery-snacks',
      nameKn: 'ಬೇಕರಿ ಮತ್ತು ತಿಂಡಿಗಳು',
      description: 'Fresh bread, buns, traditional snacks, and savouries',
      icon: 'croissant',
    },
    {
      name: 'Spices & Oils',
      slug: 'spices-oils',
      nameKn: 'ಮಸಾಲೆಗಳು ಮತ್ತು ಎಣ್ಣೆಗಳು',
      description: 'Cold-pressed oils, local spices, and condiments',
      icon: 'flame',
    },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryData) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    categories[cat.slug] = saved.id;
  }

  // 3. Demo Vendors (4 approved + 1 pending for admin approval workflow)
  const vendorSeeds = [
    {
      user: {
        name: 'Ramesh Gowda',
        email: 'vendor1@vendorconnect.local',
        phone: '+91-9800000101',
        language: 'kn',
      },
      vendor: {
        ownerName: 'Ramesh Gowda',
        shopName: 'Kaveri Fresh Greens',
        email: 'vendor1@vendorconnect.local',
        phone: '+91-9800000101',
        description: 'Morning farm-direct vegetables and leafy greens from Mandya farms.',
        address: '12, 4th Cross, Gandhi Bazaar Main Road, Basavanagudi',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560004',
        latitude: 12.9452,
        longitude: 77.5714,
        businessCategory: 'Vegetables',
        verificationStatus: 'APPROVED',
        openingHours: '06:30 AM - 09:00 PM',
      },
    },
    {
      user: {
        name: 'Lakshmi Devi',
        email: 'vendor2@vendorconnect.local',
        phone: '+91-9800000102',
        language: 'kn',
      },
      vendor: {
        ownerName: 'Lakshmi Devi',
        shopName: 'Nandini Corner Mart',
        email: 'vendor2@vendorconnect.local',
        phone: '+91-9800000102',
        description: 'Neighborhood grocery, fresh produce, fruits, and dairy essentials.',
        address: '45, 9th Main Road, 3rd Block, Jayanagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560011',
        latitude: 12.9279,
        longitude: 77.5838,
        businessCategory: 'Dairy',
        verificationStatus: 'APPROVED',
        openingHours: '06:00 AM - 09:30 PM',
      },
    },
    {
      user: {
        name: 'Mohammed Rafiq',
        email: 'vendor3@vendorconnect.local',
        phone: '+91-9800000103',
        language: 'en',
      },
      vendor: {
        ownerName: 'Mohammed Rafiq',
        shopName: 'Deccan Fruit & Spice House',
        email: 'vendor3@vendorconnect.local',
        phone: '+91-9800000103',
        description: 'Handpicked seasonal fruits, spices, cold-pressed oils, and dry goods.',
        address: '88, 11th Cross, Sampige Road, Malleswaram',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560003',
        latitude: 13.0031,
        longitude: 77.5643,
        businessCategory: 'Fruits',
        verificationStatus: 'APPROVED',
        openingHours: '07:00 AM - 09:30 PM',
      },
    },
    {
      user: {
        name: 'Suresh Shetty',
        email: 'vendor4@vendorconnect.local',
        phone: '+91-9800000104',
        language: 'en',
      },
      vendor: {
        ownerName: 'Suresh Shetty',
        shopName: 'Karavali Grains & Bakery',
        email: 'vendor4@vendorconnect.local',
        phone: '+91-9800000104',
        description: 'Organic millets, traditional grains, freshly baked buns, and snacks.',
        address: '21, 100 Feet Road, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560038',
        latitude: 12.9719,
        longitude: 77.6412,
        businessCategory: 'Grains & Pulses',
        verificationStatus: 'APPROVED',
        openingHours: '07:30 AM - 08:30 PM',
      },
    },
    {
      user: {
        name: 'Anitha Rao',
        email: 'vendor.pending@vendorconnect.local',
        phone: '+91-9800000105',
        language: 'kn',
      },
      vendor: {
        ownerName: 'Anitha Rao',
        shopName: 'Malnad Home Spices',
        email: 'vendor.pending@vendorconnect.local',
        phone: '+91-9800000105',
        description: 'Homemade pepper, cardamom, and traditional spice blends from Chikmagalur.',
        address: '14, CMH Road, Ulsoor',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560008',
        latitude: 12.9817,
        longitude: 77.6288,
        businessCategory: 'Spices & Oils',
        verificationStatus: 'PENDING',
        openingHours: '09:00 AM - 07:00 PM',
      },
    },
  ];

  const vendors: Record<string, { id: string; userId: string }> = {};
  for (const vs of vendorSeeds) {
    const user = await prisma.user.upsert({
      where: { email: vs.user.email },
      update: {},
      create: {
        name: vs.user.name,
        email: vs.user.email,
        passwordHash: vendorPasswordHash,
        phone: vs.user.phone,
        role: 'VENDOR',
        language: vs.user.language,
        isActive: true,
      },
    });
    const vendor = await prisma.vendor.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        ...vs.vendor,
        userId: user.id,
      },
    });
    vendors[vs.user.email] = { id: vendor.id, userId: user.id };
  }

  // 4. Demo Customers (5 customers)
  const customerSeeds = [
    { name: 'Priya Nair', email: 'customer1@vendorconnect.local', phone: '+91-9700000201', city: 'Bengaluru', address: 'Basavanagudi', lat: 12.942, lng: 77.573, language: 'en' },
    { name: 'Arjun Kulkarni', email: 'customer2@vendorconnect.local', phone: '+91-9700000202', city: 'Bengaluru', address: 'Jayanagar 4th Block', lat: 12.925, lng: 77.581, language: 'kn' },
    { name: 'Meera Joshi', email: 'customer3@vendorconnect.local', phone: '+91-9700000203', city: 'Bengaluru', address: 'Malleswaram 8th Cross', lat: 13.001, lng: 77.568, language: 'en' },
    { name: 'Karthik Bhat', email: 'customer4@vendorconnect.local', phone: '+91-9700000204', city: 'Bengaluru', address: 'Indiranagar 12th Main', lat: 12.971, lng: 77.638, language: 'kn' },
    { name: 'Divya Hegde', email: 'customer5@vendorconnect.local', phone: '+91-9700000205', city: 'Bengaluru', address: 'Koramangala 5th Block', lat: 12.935, lng: 77.619, language: 'en' },
  ];

  const customers: string[] = [];
  for (const cs of customerSeeds) {
    const user = await prisma.user.upsert({
      where: { email: cs.email },
      update: {},
      create: {
        name: cs.name,
        email: cs.email,
        passwordHash: customerPasswordHash,
        phone: cs.phone,
        role: 'CUSTOMER',
        language: cs.language,
        isActive: true,
        customerProfile: {
          create: {
            address: cs.address,
            city: cs.city,
            state: 'Karnataka',
            pinCode: '560004',
            latitude: cs.lat,
            longitude: cs.lng,
          },
        },
      },
    });
    customers.push(user.id);
  }

  // 5. Products (18+ products with overlapping names across vendors for comparison!)
  const existingProductCount = await prisma.product.count();
  if (existingProductCount === 0) {
    const v1 = vendors['vendor1@vendorconnect.local'].id;
    const v2 = vendors['vendor2@vendorconnect.local'].id;
    const v3 = vendors['vendor3@vendorconnect.local'].id;
    const v4 = vendors['vendor4@vendorconnect.local'].id;

    const productSeeds = [
      // Vendor 1: Kaveri Fresh Greens
      { vendorId: v1, categoryId: categories['vegetables'], name: 'Tomato', nameKn: 'ಟೊಮೇಟೊ', description: 'Fresh ripe country tomatoes picked this morning', unit: 'kg', price: 28, stockQuantity: 45, availabilityStatus: 'AVAILABLE' },
      { vendorId: v1, categoryId: categories['vegetables'], name: 'Onion', nameKn: 'ಈರುಳ್ಳಿ', description: 'Medium red Nashik onions, dry skin', unit: 'kg', price: 36, stockQuantity: 60, availabilityStatus: 'AVAILABLE' },
      { vendorId: v1, categoryId: categories['vegetables'], name: 'Potato', nameKn: 'ಆಲೂಗಡ್ಡೆ', description: 'Clean Kolar potatoes ideal for curry and frying', unit: 'kg', price: 30, stockQuantity: 50, availabilityStatus: 'AVAILABLE' },
      { vendorId: v1, categoryId: categories['vegetables'], name: 'Coriander Leaves', nameKn: 'ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು', description: 'Aromatic fresh farm coriander bunch', unit: 'bunch', price: 15, stockQuantity: 12, availabilityStatus: 'LIMITED_STOCK' },
      { vendorId: v1, categoryId: categories['vegetables'], name: 'Green Chilli', nameKn: 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ', description: 'Spicy green chillies from Mandya', unit: 'kg', price: 64, stockQuantity: 8, availabilityStatus: 'LIMITED_STOCK' },
      { vendorId: v1, categoryId: categories['vegetables'], name: 'Carrot', nameKn: 'ಕ್ಯಾರೆಟ್', description: 'Sweet Ooty carrots', unit: 'kg', price: 48, stockQuantity: 0, availabilityStatus: 'OUT_OF_STOCK' },

      // Vendor 2: Nandini Corner Mart (overlapping products for comparison!)
      { vendorId: v2, categoryId: categories['vegetables'], name: 'Tomato', nameKn: 'ಟೊಮೇಟೊ', description: 'Hybrid firm salad tomatoes', unit: 'kg', price: 32, stockQuantity: 25, availabilityStatus: 'AVAILABLE' },
      { vendorId: v2, categoryId: categories['vegetables'], name: 'Onion', nameKn: 'ಈರುಳ್ಳಿ', description: 'Graded kitchen onions', unit: 'kg', price: 34, stockQuantity: 40, availabilityStatus: 'AVAILABLE' },
      { vendorId: v2, categoryId: categories['vegetables'], name: 'Potato', nameKn: 'ಆಲೂಗಡ್ಡೆ', description: 'Farm-washed potatoes', unit: 'kg', price: 33, stockQuantity: 10, availabilityStatus: 'LIMITED_STOCK' },
      { vendorId: v2, categoryId: categories['dairy'], name: 'Fresh Milk', nameKn: 'ತಾಜಾ ಹಾಲು', description: 'Pasteurized toned daily milk packet', unit: 'liter', price: 46, stockQuantity: 35, availabilityStatus: 'AVAILABLE' },
      { vendorId: v2, categoryId: categories['dairy'], name: 'Farm Curd', nameKn: 'ಮೊಸರು', description: 'Thick natural set curd', unit: 'kg', price: 60, stockQuantity: 18, availabilityStatus: 'AVAILABLE' },
      { vendorId: v2, categoryId: categories['dairy'], name: 'Fresh Paneer', nameKn: 'ಪನೀರ್', description: 'Soft cottage cheese block', unit: 'pack', price: 95, stockQuantity: 6, availabilityStatus: 'LIMITED_STOCK' },

      // Vendor 3: Deccan Fruit & Spice House
      { vendorId: v3, categoryId: categories['fruits'], name: 'Banana', nameKn: 'ಬಾಳೆಹಣ್ಣು', description: 'Yelakki small sweet bananas', unit: 'kg', price: 78, stockQuantity: 22, availabilityStatus: 'AVAILABLE' },
      { vendorId: v3, categoryId: categories['fruits'], name: 'Apple', nameKn: 'ಸೇಬು', description: 'Crisp Shimla red apples', unit: 'kg', price: 155, stockQuantity: 16, availabilityStatus: 'AVAILABLE' },
      { vendorId: v3, categoryId: categories['vegetables'], name: 'Tomato', nameKn: 'ಟೊಮೇಟೊ', description: 'Organic cherry-grade local tomatoes', unit: 'kg', price: 35, stockQuantity: 14, availabilityStatus: 'AVAILABLE' },
      { vendorId: v3, categoryId: categories['spices-oils'], name: 'Turmeric Powder', nameKn: 'ಅರಿಶಿನ ಪುಡಿ', description: 'Pure stone-ground Erode turmeric', unit: 'pack', price: 85, stockQuantity: 20, availabilityStatus: 'AVAILABLE' },

      // Vendor 4: Karavali Grains & Bakery
      { vendorId: v4, categoryId: categories['grains-pulses'], name: 'Sona Masoori Rice', nameKn: 'ಸೋನಾ ಮಸೂರಿ ಅಕ್ಕಿ', description: 'Aged steam rice, low GI', unit: 'kg', price: 62, stockQuantity: 100, availabilityStatus: 'AVAILABLE' },
      { vendorId: v4, categoryId: categories['grains-pulses'], name: 'Ragi Flour', nameKn: 'ರಾಗಿ ಹಿಟ್ಟು', description: 'Stone-milled finger millet flour', unit: 'kg', price: 54, stockQuantity: 30, availabilityStatus: 'AVAILABLE' },
      { vendorId: v4, categoryId: categories['bakery-snacks'], name: 'Whole Wheat Bread', nameKn: 'ಗೋಧಿ ಬ್ರೆಡ್', description: 'Freshly baked morning loaf', unit: 'pack', price: 45, stockQuantity: 9, availabilityStatus: 'LIMITED_STOCK' },
      { vendorId: v4, categoryId: categories['fruits'], name: 'Banana', nameKn: 'ಬಾಳೆಹಣ್ಣು', description: 'Robusta green-yellow bananas', unit: 'dozen', price: 60, stockQuantity: 15, availabilityStatus: 'AVAILABLE' },
    ];

    const createdProducts = [];
    for (const p of productSeeds) {
      const prod = await prisma.product.create({ data: p });
      await prisma.productAvailabilityHistory.create({
        data: {
          productId: prod.id,
          newPrice: prod.price,
          newQuantity: prod.stockQuantity,
          newStatus: prod.availabilityStatus,
          source: 'MANUAL',
          note: 'Initial stock listing',
        },
      });
      createdProducts.push(prod);
    }

    // 6. Offers (3 active end-of-day offers + 2 expired offers)
    const now = new Date();
    const inHours = (h: number) => new Date(now.getTime() + h * 60 * 60 * 1000);
    const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);

    const findProd = (vendorId: string, name: string) =>
      createdProducts.find((p) => p.vendorId === vendorId && p.name === name)!;

    const tomatoV1 = findProd(v1, 'Tomato');
    const corianderV1 = findProd(v1, 'Coriander Leaves');
    const paneerV2 = findProd(v2, 'Fresh Paneer');
    const bananaV3 = findProd(v3, 'Banana');
    const breadV4 = findProd(v4, 'Whole Wheat Bread');

    await prisma.offer.createMany({
      data: [
        {
          vendorId: v1,
          productId: tomatoV1.id,
          title: 'Evening Fresh Tomato Clearance',
          description: 'Farm-fresh country tomatoes at end-of-day savings.',
          originalPrice: 28,
          discountedPrice: 20,
          discountPercentage: 29,
          quantityAvailable: 15,
          startTime: hoursAgo(2),
          expiryTime: inHours(6),
          isActive: true,
        },
        {
          vendorId: v2,
          productId: paneerV2.id,
          title: 'Today Only Paneer Deal',
          description: 'Fresh batch soft paneer packs before closing.',
          originalPrice: 95,
          discountedPrice: 72,
          discountPercentage: 24,
          quantityAvailable: 6,
          startTime: hoursAgo(1),
          expiryTime: inHours(5),
          isActive: true,
        },
        {
          vendorId: v4,
          productId: breadV4.id,
          title: 'Fresh Evening Loaf Offer',
          description: 'Same-day baked whole wheat bread loaves.',
          originalPrice: 45,
          discountedPrice: 30,
          discountPercentage: 33,
          quantityAvailable: 9,
          startTime: hoursAgo(1),
          expiryTime: inHours(4),
          isActive: true,
        },
        // Expired offers
        {
          vendorId: v1,
          productId: corianderV1.id,
          title: 'Yesterday Leafy Bundle',
          description: 'Previous evening clearance offer (expired).',
          originalPrice: 15,
          discountedPrice: 10,
          discountPercentage: 33,
          quantityAvailable: 5,
          startTime: hoursAgo(30),
          expiryTime: hoursAgo(22),
          isActive: false,
        },
        {
          vendorId: v3,
          productId: bananaV3.id,
          title: 'Weekend Banana Special',
          description: 'Past weekend promotional discount (expired).',
          originalPrice: 78,
          discountedPrice: 60,
          discountPercentage: 23,
          quantityAvailable: 10,
          startTime: hoursAgo(50),
          expiryTime: hoursAgo(40),
          isActive: false,
        },
      ],
    });

    // 7. Sample Enquiries + Responses
    const enq1 = await prisma.enquiry.create({
      data: {
        customerId: customers[0],
        vendorId: v1,
        productId: tomatoV1.id,
        subject: 'Bulk 5kg Tomato Availability',
        message: 'Do you have 5 kg of firm country tomatoes available for pickup around 6 PM?',
        status: 'RESPONDED',
        responses: {
          create: {
            responderId: vendors['vendor1@vendorconnect.local'].userId,
            message: 'Yes! I have set aside 5 kg fresh tomatoes at ₹20/kg with the evening offer.',
          },
        },
      },
    });

    await prisma.enquiry.create({
      data: {
        customerId: customers[1],
        vendorId: v2,
        productId: paneerV2.id,
        subject: 'Evening Paneer Stock',
        message: 'Is the ₹72 paneer offer pack still available for two packs?',
        status: 'PENDING',
      },
    });

    await prisma.enquiry.create({
      data: {
        customerId: customers[2],
        vendorId: v3,
        productId: bananaV3.id,
        subject: 'Yelakki Banana Ripeness',
        message: 'Are today’s Yelakki bananas ripe enough for immediate use?',
        status: 'CLOSED',
        responses: {
          create: {
            responderId: vendors['vendor3@vendorconnect.local'].userId,
            message: 'Yes, we have both ready-to-eat and slightly green bunches available.',
          },
        },
      },
    });

    // 8. Sample Notifications
    await prisma.notification.createMany({
      data: [
        {
          userId: customers[0],
          title: 'Vendor Responded to Enquiry',
          message: 'Kaveri Fresh Greens replied to your enquiry about Tomato.',
          type: 'ENQUIRY',
          link: `/customer/enquiries`,
          isRead: false,
        },
        {
          userId: vendors['vendor2@vendorconnect.local'].userId,
          title: 'New Customer Enquiry',
          message: 'Arjun Kulkarni asked about Evening Paneer Stock.',
          type: 'ENQUIRY',
          link: `/vendor/enquiries`,
          isRead: false,
        },
        {
          userId: admin.id,
          title: 'Vendor Approval Pending',
          message: 'Malnad Home Spices submitted a vendor registration for review.',
          type: 'VENDOR_APPROVAL',
          link: `/admin/vendors`,
          isRead: false,
        },
      ],
    });

    console.log(`✅ Created ${createdProducts.length} products, 5 offers, 3 enquiries (e.g. ${enq1.id}).`);
  } else {
    console.log(`ℹ Database already contains ${existingProductCount} products — skipping sample product creation.`);
  }

  // 9. Ballari (Bellary) city vendors & products (added idempotently)
  const ballariSeeds = [
    {
      user: {
        name: 'Basavaraj Naik',
        email: 'vendor.ballari1@vendorconnect.local',
        phone: '+91-9800000301',
        language: 'kn',
      },
      vendor: {
        ownerName: 'Basavaraj Naik',
        shopName: 'Tungabhadra Fresh Mart',
        email: 'vendor.ballari1@vendorconnect.local',
        phone: '+91-9800000301',
        description: 'Fresh Ballari farm vegetables, onions, tomatoes, and leafy greens daily.',
        address: '18, 2nd Main, Gandhi Nagar',
        city: 'Ballari',
        state: 'Karnataka',
        pinCode: '583103',
        latitude: 15.1512,
        longitude: 76.9351,
        businessCategory: 'Vegetables',
        verificationStatus: 'APPROVED',
        openingHours: '06:30 AM - 09:00 PM',
      },
      products: [
        { categorySlug: 'vegetables', name: 'Tomato', nameKn: 'ಟೊಮೇಟೊ', description: 'Locally grown fresh Ballari tomatoes', unit: 'kg', price: 26, stockQuantity: 55, availabilityStatus: 'AVAILABLE' },
        { categorySlug: 'vegetables', name: 'Onion', nameKn: 'ಈರುಳ್ಳಿ', description: 'Crisp Bellary red onions straight from local farms', unit: 'kg', price: 32, stockQuantity: 70, availabilityStatus: 'AVAILABLE' },
        { categorySlug: 'vegetables', name: 'Potato', nameKn: 'ಆಲೂಗಡ್ಡೆ', description: 'Clean everyday kitchen potatoes', unit: 'kg', price: 29, stockQuantity: 35, availabilityStatus: 'AVAILABLE' },
        { categorySlug: 'vegetables', name: 'Green Chilli', nameKn: 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ', description: 'Fresh spicy green chillies', unit: 'kg', price: 58, stockQuantity: 10, availabilityStatus: 'LIMITED_STOCK' },
      ],
    },
    {
      user: {
        name: 'Shobha Reddy',
        email: 'vendor.ballari2@vendorconnect.local',
        phone: '+91-9800000302',
        language: 'en',
      },
      vendor: {
        ownerName: 'Shobha Reddy',
        shopName: 'Kanakagiri Grains & Dairy',
        email: 'vendor.ballari2@vendorconnect.local',
        phone: '+91-9800000302',
        description: 'Quality rice, millets, fresh daily milk, curd, and spices in Cowl Bazaar, Ballari.',
        address: '42, Station Road, Cowl Bazaar',
        city: 'Ballari',
        state: 'Karnataka',
        pinCode: '583102',
        latitude: 15.1394,
        longitude: 76.9214,
        businessCategory: 'Grains & Pulses',
        verificationStatus: 'APPROVED',
        openingHours: '07:00 AM - 09:00 PM',
      },
      products: [
        { categorySlug: 'grains-pulses', name: 'Sona Masoori Rice', nameKn: 'ಸೋನಾ ಮಸೂರಿ ಅಕ್ಕಿ', description: 'Premium Tungabhadra belt aged rice', unit: 'kg', price: 58, stockQuantity: 120, availabilityStatus: 'AVAILABLE' },
        { categorySlug: 'dairy', name: 'Fresh Milk', nameKn: 'ತಾಜಾ ಹಾಲು', description: 'Fresh morning pasteurized milk', unit: 'liter', price: 45, stockQuantity: 40, availabilityStatus: 'AVAILABLE' },
        { categorySlug: 'fruits', name: 'Banana', nameKn: 'ಬಾಳೆಹಣ್ಣು', description: 'Sweet ripe local bananas', unit: 'kg', price: 65, stockQuantity: 20, availabilityStatus: 'AVAILABLE' },
        { categorySlug: 'spices-oils', name: 'Turmeric Powder', nameKn: 'ಅರಿಶಿನ ಪುಡಿ', description: 'Aromatic stone-ground turmeric', unit: 'pack', price: 80, stockQuantity: 18, availabilityStatus: 'AVAILABLE' },
      ],
    },
  ];

  for (const bs of ballariSeeds) {
    const user = await prisma.user.upsert({
      where: { email: bs.user.email },
      update: {},
      create: {
        name: bs.user.name,
        email: bs.user.email,
        passwordHash: vendorPasswordHash,
        phone: bs.user.phone,
        role: 'VENDOR',
        language: bs.user.language,
        isActive: true,
      },
    });
    const vendor = await prisma.vendor.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        ...bs.vendor,
        userId: user.id,
      },
    });
    const existingVendorProducts = await prisma.product.count({ where: { vendorId: vendor.id } });
    if (existingVendorProducts === 0) {
      for (const p of bs.products) {
        const prod = await prisma.product.create({
          data: {
            vendorId: vendor.id,
            categoryId: categories[p.categorySlug],
            name: p.name,
            nameKn: p.nameKn,
            description: p.description,
            unit: p.unit,
            price: p.price,
            stockQuantity: p.stockQuantity,
            availabilityStatus: p.availabilityStatus,
          },
        });
        await prisma.productAvailabilityHistory.create({
          data: {
            productId: prod.id,
            newPrice: prod.price,
            newQuantity: prod.stockQuantity,
            newStatus: prod.availabilityStatus,
            source: 'MANUAL',
            note: 'Initial Ballari shop listing',
          },
        });
      }

      // Add one active evening offer for Ballari Tomatoes
      if (bs.vendor.email === 'vendor.ballari1@vendorconnect.local') {
        const tomato = await prisma.product.findFirst({
          where: { vendorId: vendor.id, name: 'Tomato' },
        });
        if (tomato) {
          const now = new Date();
          await prisma.offer.create({
            data: {
              vendorId: vendor.id,
              productId: tomato.id,
              title: 'Ballari Evening Tomato Saver',
              description: 'Fresh local tomatoes at evening discount in Gandhi Nagar, Ballari.',
              originalPrice: 26,
              discountedPrice: 19,
              discountPercentage: 27,
              quantityAvailable: 20,
              startTime: new Date(now.getTime() - 3600000),
              expiryTime: new Date(now.getTime() + 6 * 3600000),
              isActive: true,
            },
          });
        }
      }
      console.log(`✅ Added Ballari vendor "${bs.vendor.shopName}" with ${bs.products.length} products.`);
    }
  }

  console.log('✅ Seed complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
