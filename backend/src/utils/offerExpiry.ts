import { prisma } from '../config/prisma';

/**
 * Automatically marks any active offers whose expiryTime has passed as inactive.
 * Returns the number of offers deactivated.
 */
export async function deactivateExpiredOffers(): Promise<number> {
  const now = new Date();
  const result = await prisma.offer.updateMany({
    where: {
      isActive: true,
      expiryTime: {
        lte: now,
      },
    },
    data: {
      isActive: false,
    },
  });
  return result.count;
}
