import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { Todo } from '@workspace/database'


import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type { TodoRepository } from '@/modules/todo/application/ports/todo.repository.port'
import type { InsertTodo } from '@workspace/database'

/**
 * Todo Repository TypeORM implementation
 */
@Injectable()
export class TodoRepositoryImpl implements TodoRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get todos() {
    return this.txHost.tx.getRepository(Todo)
  }

  async findAll(): Promise<Todo[]> {
    return this.todos.find()
  }

  async findById(id: string): Promise<Todo | null> {
    return this.todos.findOneBy({ id })
  }

  async create(data: Omit<InsertTodo, 'id' | 'createdAt' | 'updatedAt'>): Promise<Todo> {
    return this.todos.save(this.todos.create(data))
  }

  async update(
    id: string,
    data: Partial<Omit<InsertTodo, 'id' | 'createdAt' | 'updatedAt'>>,
  ): Promise<Todo | null> {
    try {
      if (Object.keys(data).length > 0) await this.todos.update({ id }, data)
      return await this.findById(id)
    } catch {
      return null
    }
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.todos.delete({ id })
    return (result.affected ?? 0) > 0
  }
}
