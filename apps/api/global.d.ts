declare global {
  namespace Express {
    interface Request {
      appUser?: { id: string; email: string };
      adminUser?: { id: string; email: string; isSuperAdmin: boolean };
    }
  }
}

export {};
