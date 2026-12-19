import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { sendSuccess } from '../utils/response';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function listCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const includeInactive = req.query.includeInactive === 'true' && req.user?.role === 'ADMIN';
    const categories = await prisma.category.findMany({
      where: includeInactive ? {} : { isActive: true },
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
      orderBy: { name: 'asc' },
    });
    return sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, nameKn, description, icon } = req.body;
    const slug = slugify(name);

    const exists = await prisma.category.findFirst({
      where: { OR: [{ name }, { slug }] },
    });
    if (exists) {
      throw AppError.conflict('A category with this name already exists');
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        nameKn: nameKn || null,
        description: description || null,
        icon: icon || null,
      },
    });
    return sendSuccess(res, category, 'Category created successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const { name, nameKn, description, icon, isActive } = req.body;

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw AppError.notFound('Category not found');

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name, slug: slugify(name) } : {}),
        ...(nameKn !== undefined ? { nameKn: nameKn || null } : {}),
        ...(description !== undefined ? { description: description || null } : {}),
        ...(icon !== undefined ? { icon: icon || null } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
    });

    return sendSuccess(res, category, 'Category updated successfully');
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const existing = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) throw AppError.notFound('Category not found');

    if (existing._count.products > 0) {
      throw AppError.badRequest(
        `Cannot delete "${existing.name}" because ${existing._count.products} product(s) reference it. Deactivate it instead.`
      );
    }

    await prisma.category.delete({ where: { id } });
    return sendSuccess(res, { id }, 'Category deleted successfully');
  } catch (err) {
    next(err);
  }
}
