import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'
import { requireUser, visibleRepertorioCifras } from '@/lib/api-access'

const prisma = new PrismaClient()

const repertorioSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  description: z.string().optional()
})

// GET - Listar repertórios
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const user = await requireUser(request)
    const includeAdminRepertorios = searchParams.get('includeAdminRepertorios') === 'true'
    const where = includeAdminRepertorios && user.role === 'USER'
      ? { OR: [{ userId: user.id }, { user: { role: 'ADMIN' as const } }] }
      : { userId: user.id }

    const repertorios = await prisma.repertorio.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        },
        cifras: {
          where: visibleRepertorioCifras(user),
          include: {
            cifra: {
              select: {
                id: true,
                title: true,
                artist: true,
                currentKey: true,
                lyrics: true
              }
            }
          },
          orderBy: { order: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      success: true,
      data: repertorios
    })

  } catch (error) {
    if (error instanceof Response) return error
    console.error('Erro ao buscar repertórios:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

// POST - Criar repertório
export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request)
    const body = await request.json()
    const validatedData = repertorioSchema.parse(body)

    const repertorio = await prisma.repertorio.create({
      data: { ...validatedData, userId: user.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        },
        cifras: {
          where: visibleRepertorioCifras(user),
          include: {
            cifra: {
              select: {
                id: true,
                title: true,
                artist: true,
                currentKey: true,
                lyrics: true
              }
            }
          },
          orderBy: { order: 'asc' }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: repertorio
    })

  } catch (error) {
    if (error instanceof Response) return error
    console.error('Erro ao criar repertório:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
