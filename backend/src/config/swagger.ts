export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'VendorConnect REST API',
    version: '1.0.0',
    description:
      'Complete REST API documentation for VendorConnect — a full-stack local vendor digital marketplace with SQLite, Prisma ORM, JWT auth, Haversine nearby discovery, product comparison, enquiries, end-of-day offers, and admin governance.',
  },
  servers: [
    {
      url: 'http://localhost:5000/api',
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Customers' },
    { name: 'Vendors' },
    { name: 'Products' },
    { name: 'Categories' },
    { name: 'Enquiries' },
    { name: 'Offers' },
    { name: 'Locations' },
    { name: 'Admin' },
    { name: 'Notifications' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'API health check',
        responses: { '200': { description: 'Server is running' } },
      },
    },
    '/auth/register/customer': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new customer account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 6 },
                  phone: { type: 'string' },
                  language: { type: 'string', enum: ['en', 'kn'] },
                  city: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Customer registered' }, '409': { description: 'Email already exists' } },
      },
    },
    '/auth/register/vendor': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new vendor shop (PENDING admin approval)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object' } } },
        },
        responses: { '201': { description: 'Vendor registered' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate user and obtain JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current authenticated user',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'User profile returned' } },
      },
    },
    '/customers/dashboard': {
      get: {
        tags: ['Customers'],
        summary: 'Customer dashboard metrics and recent enquiries',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Dashboard data' } },
      },
    },
    '/customers/profile': {
      get: {
        tags: ['Customers'],
        summary: 'Get customer profile',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Customer profile' } },
      },
      put: {
        tags: ['Customers'],
        summary: 'Update customer profile',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Profile updated' } },
      },
    },
    '/vendors': {
      get: {
        tags: ['Vendors'],
        summary: 'List approved vendors with search, category, city, and Haversine distance sorting',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'city', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'lat', in: 'query', schema: { type: 'number' } },
          { name: 'lng', in: 'query', schema: { type: 'number' } },
          { name: 'maxDistance', in: 'query', schema: { type: 'number' } },
        ],
        responses: { '200': { description: 'Approved vendors list' } },
      },
    },
    '/vendors/{id}': {
      get: {
        tags: ['Vendors'],
        summary: 'Get vendor shop details, products, and active offers',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Vendor details' }, '404': { description: 'Not found' } },
      },
    },
    '/vendors/me/dashboard': {
      get: {
        tags: ['Vendors'],
        summary: 'Vendor shop analytics dashboard',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Vendor dashboard stats' } },
      },
    },
    '/vendors/me/profile': {
      get: {
        tags: ['Vendors'],
        summary: 'Get authenticated vendor profile',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Vendor profile' } },
      },
      put: {
        tags: ['Vendors'],
        summary: 'Update authenticated vendor shop profile',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Updated vendor profile' } },
      },
    },
    '/vendors/me/image': {
      post: {
        tags: ['Vendors'],
        summary: 'Upload shop banner or logo image (multipart/form-data)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'type', in: 'query', schema: { type: 'string', enum: ['logo', 'image'] } }],
        responses: { '200': { description: 'Image uploaded' } },
      },
    },
    '/products': {
      get: {
        tags: ['Products'],
        summary: 'Search and filter products across approved vendors',
        responses: { '200': { description: 'Products list' } },
      },
      post: {
        tags: ['Products'],
        summary: 'Create a product (Vendor only)',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Product created' } },
      },
    },
    '/products/compare': {
      get: {
        tags: ['Products'],
        summary: 'Compare matching products across vendors with unit-mismatch detection',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['price', 'distance'] } },
          { name: 'lat', in: 'query', schema: { type: 'number' } },
          { name: 'lng', in: 'query', schema: { type: 'number' } },
        ],
        responses: { '200': { description: 'Comparison results' } },
      },
    },
    '/products/mine': {
      get: {
        tags: ['Products'],
        summary: 'List products belonging to the authenticated vendor',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Vendor products' } },
      },
    },
    '/products/{id}': {
      get: {
        tags: ['Products'],
        summary: 'Get product details and availability history',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Product details' } },
      },
      put: {
        tags: ['Products'],
        summary: 'Update product details (Vendor owner)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Updated product' } },
      },
      delete: {
        tags: ['Products'],
        summary: 'Delete product (Vendor owner or Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Product deleted' } },
      },
    },
    '/products/{id}/availability': {
      patch: {
        tags: ['Products'],
        summary: 'Quick-update product price, stock quantity, and availability (supports MANUAL, VOICE_KN, VOICE_EN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Availability updated and history recorded' } },
      },
    },
    '/categories': {
      get: { tags: ['Categories'], summary: 'List active categories', responses: { '200': { description: 'Categories list' } } },
      post: { tags: ['Categories'], summary: 'Create category (Admin)', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Created' } } },
    },
    '/enquiries': {
      post: { tags: ['Enquiries'], summary: 'Submit customer enquiry to vendor', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Created' } } },
    },
    '/enquiries/my': {
      get: { tags: ['Enquiries'], summary: 'Customer enquiry history', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Enquiries list' } } },
    },
    '/enquiries/vendor': {
      get: { tags: ['Enquiries'], summary: 'Incoming vendor enquiries', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Vendor enquiries' } } },
    },
    '/enquiries/{id}/respond': {
      post: { tags: ['Enquiries'], summary: 'Reply to enquiry', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Reply recorded' } } },
    },
    '/enquiries/{id}/status': {
      patch: { tags: ['Enquiries'], summary: 'Update enquiry status', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Status updated' } } },
    },
    '/offers': {
      get: { tags: ['Offers'], summary: 'List active non-expired daily discount offers', responses: { '200': { description: 'Active offers' } } },
      post: { tags: ['Offers'], summary: 'Create discount offer (Vendor)', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Offer created' } } },
    },
    '/offers/mine': {
      get: { tags: ['Offers'], summary: 'List vendor offers including expired', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Vendor offers' } } },
    },
    '/offers/{id}/deactivate': {
      patch: { tags: ['Offers'], summary: 'Deactivate an offer', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Offer deactivated' } } },
    },
    '/locations/nearby': {
      get: {
        tags: ['Locations'],
        summary: 'Discover nearby approved vendors using Haversine formula',
        parameters: [
          { name: 'lat', in: 'query', required: true, schema: { type: 'number' } },
          { name: 'lng', in: 'query', required: true, schema: { type: 'number' } },
          { name: 'radiusKm', in: 'query', schema: { type: 'number', default: 25 } },
        ],
        responses: { '200': { description: 'Nearby vendors sorted by distance' } },
      },
    },
    '/admin/dashboard': {
      get: { tags: ['Admin'], summary: 'Platform-wide statistics and charts', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Admin dashboard' } } },
    },
    '/admin/vendors': {
      get: { tags: ['Admin'], summary: 'List all vendors including pending/rejected', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Vendors list' } } },
    },
    '/admin/vendors/{id}/approval': {
      patch: { tags: ['Admin'], summary: 'Approve or reject vendor registration', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Approval status updated' } } },
    },
    '/admin/users': {
      get: { tags: ['Admin'], summary: 'List all platform users', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Users list' } } },
    },
    '/admin/users/{id}/status': {
      patch: { tags: ['Admin'], summary: 'Activate or deactivate a user account', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Account status toggled' } } },
    },
    '/admin/monitor': {
      get: { tags: ['Admin'], summary: 'Monitor products, enquiries, and offers', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Marketplace snapshot' } } },
    },
    '/notifications': {
      get: { tags: ['Notifications'], summary: 'Get authenticated user notifications', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Notifications list' } } },
    },
  },
};
