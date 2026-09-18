import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'

const prisma = new PrismaClient()

const cifraSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório'),
  artist: z.string().min(1, 'Artista é obrigatório'),
  originalKey: z.string().optional(),
  currentKey: z.string().optional(),
  capoPosition: z.number().int().min(0).default(0),
  difficulty: z.enum(['FACIL', 'MEDIO', 'DIFICIL']).optional(),
  lyrics: z.string().min(1, 'Letra é obrigatória'),
  chords: z.any().optional(),
  chordsOriginal: z.any().optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).default([]),
  userId: z.string().min(1, 'ID do usuário é obrigatório')
})

const cifraListInclude = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true
    }
  },
  tags: {
    include: {
      tag: true
    }
  }
} as const

function parseTagFilters(tag: string | null, tagsCsv: string | null): string[] {
  const names = [
    ...(tag ? [tag] : []),
    ...(tagsCsv ? tagsCsv.split(',') : [])
  ]
    .map((name) => name.trim())
    .filter(Boolean)

  return [...new Set(names)]
}

// GET - Listar cifras
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const search = searchParams.get('search')
    const tag = searchParams.get('tag')
    const tagsCsv = searchParams.get('tags')
    const includeAdminCifras = searchParams.get('includeAdminCifras') === 'true'
    const pageParam = searchParams.get('page')
    const paginate = pageParam !== null

    // Buscar informações do usuário para verificar o role
    let currentUser = null
    if (userId) {
      currentUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true }
      })
    }

    const conditions: object[] = []

    if (userId) {
      if (includeAdminCifras && currentUser?.role === 'USER') {
        // Para usuários USER, incluir suas próprias cifras + cifras de usuários ADMIN
        conditions.push({
          OR: [
            { userId },
            { user: { role: 'ADMIN' } }
          ]
        })
      } else {
        conditions.push({ userId })
      }
    }

    if (search) {
      conditions.push({
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { artist: { contains: search, mode: 'insensitive' } }
        ]
      })
    }

    const tagNames = parseTagFilters(tag, tagsCsv)
    if (tagNames.length > 0) {
      conditions.push({
        tags: {
          some: {
            tag: {
              name: { in: tagNames }
            }
          }
        }
      })
    }

    const where = conditions.length === 0
      ? {}
      : conditions.length === 1
        ? conditions[0]
        : { AND: conditions }

    const findArgs = {
      where,
      include: cifraListInclude,
      orderBy: { updatedAt: 'desc' as const }
    }

    if (!paginate) {
      const cifras = await prisma.cifra.findMany(findArgs)
      return NextResponse.json({
        success: true,
        data: cifras
      })
    }

    let page = parseInt(pageParam, 10)
    if (Number.isNaN(page) || page < 1) page = 1

    let limit = parseInt(searchParams.get('limit') || '12', 10)
    if (Number.isNaN(limit) || limit < 1) limit = 12
    limit = Math.min(limit, 50)

    const [total, cifras] = await Promise.all([
      prisma.cifra.count({ where }),
      prisma.cifra.findMany({
        ...findArgs,
        skip: (page - 1) * limit,
        take: limit
      })
    ])

    return NextResponse.json({
      success: true,
      data: cifras,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Erro ao buscar cifras:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

// POST - Criar cifra
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validar dados de entrada
    const validatedData = cifraSchema.parse(body)
    
    // Verificar se o usuário existe
    const user = await prisma.user.findUnique({
      where: { id: validatedData.userId }
    })
    
    if (!user) {
      return NextResponse.json(
        { error: 'Usuário não encontrado' },
        { status: 404 }
      )
    }

    // Criar cifra
    const cifra = await prisma.cifra.create({
      data: {
        title: validatedData.title,
        artist: validatedData.artist,
        originalKey: validatedData.originalKey,
        currentKey: validatedData.currentKey,
        capoPosition: validatedData.capoPosition,
        difficulty: validatedData.difficulty,
        lyrics: validatedData.lyrics,
        chords: validatedData.chords,
        chordsOriginal: validatedData.chordsOriginal,
        notes: validatedData.notes,
        userId: validatedData.userId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        tags: {
          include: {
            tag: true
          }
        }
      }
    })

    // Adicionar tags se fornecidas
    if (validatedData.tags.length > 0) {
      for (const tagName of validatedData.tags) {
        // Verificar se a tag já existe
        let tag = await prisma.tag.findFirst({
          where: {
            name: tagName,
            userId: validatedData.userId
          }
        })

        // Criar tag se não existir
        if (!tag) {
          tag = await prisma.tag.create({
            data: {
              name: tagName,
              userId: validatedData.userId
            }
          })
        }

        // Conectar tag à cifra
        await prisma.cifraTag.create({
          data: {
            cifraId: cifra.id,
            tagId: tag.id
          }
        })
      }
    }

    // Buscar cifra completa com tags
    const cifraCompleta = await prisma.cifra.findUnique({
      where: { id: cifra.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        tags: {
          include: {
            tag: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: cifraCompleta
    })

  } catch (error) {
    console.error('Erro ao criar cifra:', error)
    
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
