import type { VercelRequest, VercelResponse } from '@vercel/node';

// Import all sub-handlers
import loginHandler from './_endpoints/login.js';
import usersHandler from './_endpoints/users.js';
import configHandler from './_endpoints/config.js';
import uploadHandler from './_endpoints/upload.js';
import articleMetadataHandler from './_endpoints/article-metadata.js';
import bookingsHandler from './_endpoints/bookings.js';
import mentorsHandler from './_endpoints/mentors.js';
import portfoliosHandler from './_endpoints/portfolios.js';
import adminConfigHandler from './_endpoints/admin-config.js';
import qaLibraryHandler from './_endpoints/qa-library.js';
import blobUploadHandler from './_endpoints/blob-upload.js';
import simulatorHandler from './_endpoints/simulator.js';
import qaCoursesHandler from './_endpoints/qa-courses.js';
import onboardingHandler from './_endpoints/onboarding.js';
import feedbackHandler from './_endpoints/feedback.js';
import emailCampaignsHandler from './_endpoints/email-campaigns.js';
import emailHandler from './_endpoints/email.js';
import certificatesHandler from './_endpoints/certificates.js';
import faqsHandler from './_endpoints/faqs.js';
import portfolioReviewsHandler from './_endpoints/portfolio-reviews.js';
import profileHandler from './_endpoints/profile.js';
import testimonialsHandler from './_endpoints/testimonials.js';
import paymentsHandler from './_endpoints/payments.js';
import ordersHandler from './_endpoints/orders.js';
import productsHandler from './_endpoints/products.js';
import kitsHandler from './_endpoints/kits.js';
import adminStatsHandler from './_endpoints/admin-stats.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const segments = req.query.path;
  const path = Array.isArray(segments) ? segments : typeof segments === 'string' ? segments.split('/') : [];
  const [first] = path;

  // Shift the path segment so sub-handlers receive the relative segments they expect
  req.query.path = path.slice(1);

  switch (first) {
    case 'login':
      return loginHandler(req, res);
    case 'users':
      return usersHandler(req, res);
    case 'config':
      return configHandler(req, res);
    case 'upload':
      return uploadHandler(req, res);
    case 'article-metadata':
      return articleMetadataHandler(req, res);
    case 'bookings':
      return bookingsHandler(req, res);
    case 'mentors':
      return mentorsHandler(req, res);
    case 'portfolios':
      return portfoliosHandler(req, res);
    case 'qa-library':
      return qaLibraryHandler(req, res);
    case 'blob-upload':
      return blobUploadHandler(req, res);
    case 'simulator':
      return simulatorHandler(req, res);
    case 'qa-courses':
      return qaCoursesHandler(req, res);
    case 'onboarding':
      return onboardingHandler(req, res);
    case 'feedback':
      return feedbackHandler(req, res);
    case 'email-campaigns':
      return emailCampaignsHandler(req, res);
    case 'email':
      return emailHandler(req, res);
    case 'certificates':
      return certificatesHandler(req, res);
    case 'faqs':
      return faqsHandler(req, res);
    case 'portfolio-reviews':
      return portfolioReviewsHandler(req, res);
    case 'profile':
      return profileHandler(req, res);
    case 'kits':
      return kitsHandler(req, res);
    case 'testimonials':
      return testimonialsHandler(req, res);
    case 'payments':
      return paymentsHandler(req, res);
    case 'orders':
      return ordersHandler(req, res);
    case 'products':
      return productsHandler(req, res);
    case 'admin-stats':
      return adminStatsHandler(req, res);
    case 'admin-config': {
      // Map the resource parameter from path for the admin-config sub-handler
      const subPath = req.query.path;
      req.query.resource = Array.isArray(subPath) ? subPath[0] : subPath;
      return adminConfigHandler(req, res);
    }
    default:
      return res.status(404).json({ error: 'not_found', message: `Route /api/${first || ''} not found` });
  }
}
