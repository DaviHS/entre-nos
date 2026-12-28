import { NextResponse, type NextRequest } from 'next/server'
import { get } from '@vercel/blob'
import { and, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { coupleMembers } from '@/lib/db/schema'

const PATH_RE = /^couples\/([a-zA-Z0-9-]+)\/[a-zA-Z0-9-]+\.[a-z0-9]{2,5}$/

const INLINE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'application/pdf',
]

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return new NextResponse('Não autorizado', { status: 401 })
    }

    const pathname = request.nextUrl.searchParams.get('pathname') ?? ''
    const match = PATH_RE.exec(pathname)
    if (!match) {
      return new NextResponse('Não encontrado', { status: 404 })
    }

    // Autoriza pelo vínculo verificado do usuário com o casal dono do arquivo.
    const coupleId = match[1]
    const membership = await db
      .select({ id: coupleMembers.id })
      .from(coupleMembers)
      .where(and(eq(coupleMembers.coupleId, coupleId), eq(coupleMembers.userId, session.user.id)))
      .limit(1)
    if (!membership[0]) {
      return new NextResponse('Não encontrado', { status: 404 })
    }

    const result = await get(pathname, {
      access: 'public',
      ifNoneMatch: request.headers.get('if-none-match') ?? undefined,
    })
    if (!result) {
      return new NextResponse('Não encontrado', { status: 404 })
    }
    if (result.statusCode === 304) {
      return new NextResponse(null, {
        status: 304,
        headers: { ETag: result.blob.etag, 'Cache-Control': 'private, no-cache' },
      })
    }

    const headers = new Headers({
      'Content-Type': result.blob.contentType,
      'X-Content-Type-Options': 'nosniff',
      ETag: result.blob.etag,
      'Cache-Control': 'private, no-cache',
    })
    const inline = INLINE_TYPES.includes(result.blob.contentType)
    if (!inline || request.nextUrl.searchParams.get('download') === '1') {
      headers.set('Content-Disposition', `attachment; filename="${pathname.split('/').pop()}"`)
    }
    return new NextResponse(result.stream, { headers })
  } catch (error) {
    console.error('[file] erro ao servir arquivo:', error)
    return NextResponse.json({ error: 'Falha ao carregar arquivo' }, { status: 500 })
  }
}
