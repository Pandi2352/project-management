import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Contact, ContactDocument } from './schemas/contact.schema';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { QueryContactDto } from './dto/query-contact.dto';

@Injectable()
export class ContactsService {
  constructor(
    @InjectModel(Contact.name)
    private readonly contactModel: Model<ContactDocument>,
  ) {}

  async create(createContactDto: CreateContactDto): Promise<Contact> {
    const newContact = new this.contactModel(createContactDto);
    const saved = await newContact.save();
    return this.findOne(saved.id);
  }

  async findAll(query: QueryContactDto) {
    const { page = 1, limit = 10, search, status } = query;
    const filter: Record<string, any> = {};

    if (status) {
      filter.status = status;
    }

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { company: searchRegex },
        { jobTitle: searchRegex },
      ];
    }

    const total = await this.contactModel.countDocuments(filter).exec();
    const totalPages = Math.ceil(total / limit);
    const skip = (page - 1) * limit;

    const items = await this.contactModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('projectId', 'name key')
      .exec();

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async findOne(id: string): Promise<Contact> {
    const contact = await this.contactModel
      .findById(id)
      .populate('projectId', 'name key')
      .exec();
    if (!contact) {
      throw new NotFoundException(`Contact with ID "${id}" not found`);
    }
    return contact;
  }

  async update(id: string, updateContactDto: UpdateContactDto): Promise<Contact> {
    const updatedContact = await this.contactModel
      .findByIdAndUpdate(id, updateContactDto, { new: true })
      .populate('projectId', 'name key')
      .exec();

    if (!updatedContact) {
      throw new NotFoundException(`Contact with ID "${id}" not found`);
    }
    return updatedContact;
  }


  async remove(id: string): Promise<Contact> {
    const deletedContact = await this.contactModel.findByIdAndDelete(id).exec();
    if (!deletedContact) {
      throw new NotFoundException(`Contact with ID "${id}" not found`);
    }
    return deletedContact;
  }
}
