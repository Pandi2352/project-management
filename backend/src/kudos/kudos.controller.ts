import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { KudosService } from './kudos.service';
import { CreateKudosDto } from './dto/create-kudos.dto';
import { QueryKudosDto } from './dto/query-kudos.dto';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/decorators/current-user.decorator';
import { PERMISSIONS } from '../auth/permissions';

@ApiTags('Kudos')
@ApiBearerAuth()
@Controller('kudos')
export class KudosController {
  constructor(
    private readonly kudosService: KudosService,
    private readonly configService: ConfigService,
  ) {}

  @Post()
  @RequirePermissions(PERMISSIONS.KUDOS_CREATE)
  @ApiOperation({ summary: 'Send kudos to a user' })
  create(@Body() dto: CreateKudosDto, @CurrentUser() user: AuthUser) {
    const sender = { userId: user.id, name: user.name || user.email, email: user.email };
    return this.kudosService.create(dto, sender);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.KUDOS_READ)
  @ApiOperation({ summary: 'List all kudos' })
  findAll(@Query() query: QueryKudosDto) {
    return this.kudosService.findAll(query);
  }

  @Get('received/me')
  @RequirePermissions(PERMISSIONS.KUDOS_READ)
  @ApiOperation({ summary: 'Kudos I received' })
  receivedByMe(@CurrentUser() user: AuthUser) {
    return this.kudosService.findAll({ recipientId: user.id });
  }

  @Get('sent/me')
  @RequirePermissions(PERMISSIONS.KUDOS_READ)
  @ApiOperation({ summary: 'Kudos I sent' })
  sentByMe(@CurrentUser() user: AuthUser) {
    return this.kudosService.findAll({ senderId: user.id });
  }

  @Get('gif-search')
  @RequirePermissions(PERMISSIONS.KUDOS_CREATE)
  @ApiOperation({ summary: 'Search GIFs via GIPHY' })
  async searchGifs(@Query('q') query: string) {
    const apiKey = this.configService.get<string>('GIPHY_API_KEY');
    if (!apiKey) return { data: [], gifEnabled: false };
    const url = query
      ? `https://api.giphy.com/v1/gifs/search?api_key=${apiKey}&q=${encodeURIComponent(query)}&limit=20&rating=g`
      : `https://api.giphy.com/v1/gifs/trending?api_key=${apiKey}&limit=20&rating=g`;
    const res = await fetch(url);
    if (!res.ok) return { data: [], gifEnabled: false };
    const json = await res.json();
    return {
      data: (json.data || []).map((gif: { id: string; images: Record<string, { url: string; width: number; height: number }>; title: string }) => ({
        id: gif.id,
        url: gif.images?.original?.url,
        previewUrl: gif.images?.fixed_height_small?.url,
        width: gif.images?.original?.width,
        height: gif.images?.original?.height,
        title: gif.title,
      })),
      gifEnabled: true,
    };
  }

  @Get('gif-proxy')
  @Public()
  async gifProxy(@Query('url') url: string, @Res() res: any) {
    if (!url) return res.status(400).end();
    try {
      const parsedUrl = new URL(url);
      if (!parsedUrl.hostname.endsWith('giphy.com')) {
        return res.status(430).send('Only GIPHY urls are allowed');
      }
    } catch {
      return res.status(400).end();
    }

    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'image/*' },
      });
      if (!response.ok) return res.status(502).end();
      const buffer = Buffer.from(await response.arrayBuffer());
      res.set('Content-Type', response.headers.get('content-type') || 'image/gif');
      res.set('Cache-Control', 'public, max-age=86400');
      res.set('Access-Control-Allow-Origin', '*');
      res.end(buffer);
    } catch {
      res.status(502).end();
    }
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.KUDOS_READ)
  @ApiOperation({ summary: 'Get a single kudos' })
  findOne(@Param('id') id: string) {
    return this.kudosService.findOne(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.KUDOS_DELETE)
  @ApiOperation({ summary: 'Delete your own kudos' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.kudosService.remove(id, user.id);
  }

  @Patch(':id/toggle-like')
  @RequirePermissions(PERMISSIONS.KUDOS_READ)
  @ApiOperation({ summary: 'Toggle like state on a kudos' })
  toggleLike(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.kudosService.toggleLike(id, user.id);
  }
}
