import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ContactsService } from './contacts.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { QueryContactDto } from './dto/query-contact.dto';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { PERMISSIONS } from '../auth/permissions';

@ApiTags('Contacts')
@ApiBearerAuth()
@Controller('contacts')
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.CONTACT_CREATE)
  @ApiOperation({ summary: 'Create a new contact' })
  @ApiCreatedResponse({ description: 'Contact created successfully' })
  create(@Body() dto: CreateContactDto) {
    return this.contactsService.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.CONTACT_READ)
  @ApiOperation({ summary: 'List contacts (paginated, with search & filter)' })
  @ApiOkResponse({ description: 'Paginated list of contacts' })
  findAll(@Query() query: QueryContactDto) {
    return this.contactsService.findAll(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.CONTACT_READ)
  @ApiOperation({ summary: 'Get a single contact by id' })
  @ApiOkResponse({ description: 'The contact details' })
  @ApiNotFoundResponse({ description: 'Contact not found' })
  findOne(@Param('id') id: string) {
    return this.contactsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CONTACT_UPDATE)
  @ApiOperation({ summary: 'Update an existing contact' })
  @ApiOkResponse({ description: 'Contact updated successfully' })
  @ApiNotFoundResponse({ description: 'Contact not found' })
  update(@Param('id') id: string, @Body() dto: UpdateContactDto) {
    return this.contactsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.CONTACT_DELETE)
  @ApiOperation({ summary: 'Delete a contact' })
  @ApiOkResponse({ description: 'Contact deleted successfully' })
  @ApiNotFoundResponse({ description: 'Contact not found' })
  remove(@Param('id') id: string) {
    return this.contactsService.remove(id);
  }
}
