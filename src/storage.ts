import * as vscode from 'vscode';
import { TodoData, CategoryData } from './models';

const TODO_KEY = 'myTodoList.todos';
const CATEGORY_KEY = 'myTodoList.categories';

export class StorageService {
  constructor(private context: vscode.ExtensionContext) {
    this.migrate();
  }

  // Migrate old data that may not have the notes field
  private migrate(): void {
    const todos = this.context.globalState.get<TodoData[]>(TODO_KEY, []);
    const migrated = todos.map(t => ({ ...t, notes: t.notes ?? '' }));
    this.context.globalState.update(TODO_KEY, migrated);
  }

  getTodos(): TodoData[] {
    return this.context.globalState.get<TodoData[]>(TODO_KEY, []);
  }

  saveTodos(todos: TodoData[]): void {
    this.context.globalState.update(TODO_KEY, todos);
  }

  getCategories(): CategoryData[] {
    const defaults: CategoryData[] = [
      { id: 'geral', label: '📋 Geral' },
      { id: 'trabalho', label: '💼 Trabalho' },
      { id: 'pessoal', label: '🏠 Pessoal' },
    ];
    return this.context.globalState.get<CategoryData[]>(CATEGORY_KEY, defaults);
  }

  saveCategories(categories: CategoryData[]): void {
    this.context.globalState.update(CATEGORY_KEY, categories);
  }

  addTodo(label: string, categoryId: string, priority: TodoData['priority'], notes: string = ''): TodoData {
    const todos = this.getTodos();
    const newTodo: TodoData = {
      id: `todo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      label,
      notes,
      completed: false,
      categoryId,
      priority,
      createdAt: new Date().toISOString(),
    };
    todos.push(newTodo);
    this.saveTodos(todos);
    return newTodo;
  }

  toggleTodo(id: string): TodoData | undefined {
    const todos = this.getTodos();
    const todo = todos.find(t => t.id === id);
    if (!todo) return undefined;
    todo.completed = !todo.completed;
    todo.completedAt = todo.completed ? new Date().toISOString() : undefined;
    this.saveTodos(todos);
    return todo;
  }

  editTodo(id: string, fields: Partial<Pick<TodoData, 'label' | 'notes' | 'priority' | 'categoryId'>>): void {
    const todos = this.getTodos();
    const todo = todos.find(t => t.id === id);
    if (todo) {
      Object.assign(todo, fields);
      this.saveTodos(todos);
    }
  }

  deleteTodo(id: string): void {
    const todos = this.getTodos().filter(t => t.id !== id);
    this.saveTodos(todos);
  }

  deleteCategory(id: string): void {
    const categories = this.getCategories().filter(c => c.id !== id);
    this.saveCategories(categories);
    const todos = this.getTodos().map(t =>
      t.categoryId === id ? { ...t, categoryId: 'geral' } : t
    );
    this.saveTodos(todos);
  }

  editCategory(id: string, newLabel: string): void {
    const categories = this.getCategories();
    const cat = categories.find(c => c.id === id);
    if (cat) {
      cat.label = newLabel;
      this.saveCategories(categories);
    }
  }

  clearCompleted(): number {
    const todos = this.getTodos();
    const remaining = todos.filter(t => !t.completed);
    const removed = todos.length - remaining.length;
    this.saveTodos(remaining);
    return removed;
  }

  addCategory(label: string): CategoryData {
    const categories = this.getCategories();
    const newCategory: CategoryData = {
      id: `cat_${Date.now()}`,
      label,
    };
    categories.push(newCategory);
    this.saveCategories(categories);
    return newCategory;
  }
}
