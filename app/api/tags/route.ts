import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { requireUser } from '@/lib/api-access'

const prisma = new PrismaClient()

// GET - Listar tags
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const user = await requireUser(request)
    const includeAdminTags = searchParams.get('includeAdminTags') === 'true'
    const where = includeAdminTags
      ? user.role === 'ADMIN'
        ? {}
        : { OR: [{ userId: user.id }, { user: { role: 'ADMIN' as const } }] }
      : { userId: user.id }

    const tags = await prisma.tag.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            role: true
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    })

    return NextResponse.json({
      success: true,
      data: tags
    })

  } catch (error) {
    if (error instanceof Response) return error
    console.error('Erro ao buscar tags:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
