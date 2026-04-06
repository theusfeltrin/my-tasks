import * as vscode from 'vscode';
import { TodoItem, CategoryItem, TodoNoteItem } from './models';
import { StorageService } from './storage';

type TreeNode = TodoItem | CategoryItem | TodoNoteItem;

export class TodoProvider implements vscode.TreeDataProvider<TreeNode> {
  private _onDidChangeTreeData = new vscode.EventEmitter<TreeNode | undefined | void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  constructor(private storage: StorageService) {}

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: TreeNode): vscode.TreeItem {
    return element;
  }

  getChildren(element?: TreeNode): TreeNode[] {
    // Root level: show categories
    if (!element) {
      const categories = this.storage.getCategories();
      const todos = this.storage.getTodos();
      return categories.map(cat => {
        const catTodos = todos.filter(t => t.categoryId === cat.id);
        const pending = catTodos.filter(t => !t.completed).length;
        return new CategoryItem(cat, catTodos.length, pending);
      });
    }

    // Category level: show todos
    if (element instanceof CategoryItem) {
      const todos = this.storage.getTodos()
        .filter(t => t.categoryId === element.data.id)
        .sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          const priorityOrder = { alta: 0, media: 1, baixa: 2 };
          const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
          if (pDiff !== 0) return pDiff;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
      return todos.map(t => new TodoItem(t, element.data.label));
    }

    // Todo level: show note if present
    if (element instanceof TodoItem && element.data.notes) {
      return [new TodoNoteItem(element.data.id, element.data.notes)];
    }

    return [];
  }
}
