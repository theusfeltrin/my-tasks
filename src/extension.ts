import * as vscode from 'vscode';
import { TodoProvider } from './todoProvider';
import { StorageService } from './storage';
import { TodoItem, CategoryItem } from './models';

export function activate(context: vscode.ExtensionContext) {
  const storage = new StorageService(context);
  const provider = new TodoProvider(storage);

  const treeView = vscode.window.createTreeView('todoList', {
    treeDataProvider: provider,
    showCollapseAll: true,
  });

  // ── ADD TASK ──────────────────────────────────────────────
  const addItem = vscode.commands.registerCommand('todo.addItem', async () => {
    const label = await vscode.window.showInputBox({
      prompt: 'Nome da nova task',
      placeHolder: 'Ex: Revisar PR do colega...',
      validateInput: v => v.trim() ? null : 'A task não pode ser vazia',
    });
    if (!label) return;

    const categories = storage.getCategories();
    const categoryPick = await vscode.window.showQuickPick(
      categories.map(c => ({ label: c.label, id: c.id })),
      { placeHolder: 'Escolha a categoria' }
    );
    if (!categoryPick) return;

    const priorityPick = await vscode.window.showQuickPick(
      [
        { label: '🔴 Alta', value: 'alta' as const },
        { label: '🟡 Média', value: 'media' as const },
        { label: '🟢 Baixa', value: 'baixa' as const },
      ],
      { placeHolder: 'Prioridade da task' }
    );
    if (!priorityPick) return;

    const notes = await vscode.window.showInputBox({
      prompt: 'Anotação / descrição (opcional — pressione Enter para pular)',
      placeHolder: 'Ex: Ver branch feature/login, link do ticket...',
    });

    storage.addTodo(label.trim(), categoryPick.id, priorityPick.value, notes?.trim() ?? '');
    provider.refresh();
    vscode.window.setStatusBarMessage(`✅ Task "${label}" adicionada!`, 3000);
  });

  // ── TOGGLE TASK ───────────────────────────────────────────
  const toggleItem = vscode.commands.registerCommand('todo.toggleItem', async (item: TodoItem) => {
    if (!(item instanceof TodoItem)) return;
    const updated = storage.toggleTodo(item.data.id);
    provider.refresh();
    if (updated) {
      const msg = updated.completed
        ? `🎉 Task "${updated.label}" concluída!`
        : `↩️ Task "${updated.label}" reaberta`;
      vscode.window.setStatusBarMessage(msg, 3000);
    }
  });

  // ── EDIT TASK ─────────────────────────────────────────────
  const editItem = vscode.commands.registerCommand('todo.editItem', async (item: TodoItem) => {
    if (!(item instanceof TodoItem)) return;

    const action = await vscode.window.showQuickPick(
      [
        { label: '$(edit)   Editar nome',       value: 'label' },
        { label: '$(note)   Editar anotação',   value: 'notes' },
        { label: '$(tag)    Mudar prioridade',  value: 'priority' },
        { label: '$(folder) Mudar categoria',   value: 'category' },
      ],
      { placeHolder: `O que deseja editar em "${item.data.label}"?` }
    );
    if (!action) return;

    if (action.value === 'label') {
      const newLabel = await vscode.window.showInputBox({
        prompt: 'Novo nome da task',
        value: item.data.label,
        validateInput: v => v.trim() ? null : 'O nome não pode ser vazio',
      });
      if (!newLabel || newLabel.trim() === item.data.label) return;
      storage.editTodo(item.data.id, { label: newLabel.trim() });
      vscode.window.setStatusBarMessage(`✏️ Nome atualizado!`, 3000);
    }

    if (action.value === 'notes') {
      const newNotes = await vscode.window.showInputBox({
        prompt: 'Anotação / descrição',
        value: item.data.notes,
        placeHolder: 'Deixe vazio para remover a anotação...',
      });
      if (newNotes === undefined) return;
      storage.editTodo(item.data.id, { notes: newNotes.trim() });
      vscode.window.setStatusBarMessage(`📝 Anotação atualizada!`, 3000);
    }

    if (action.value === 'priority') {
      const priorityPick = await vscode.window.showQuickPick(
        [
          { label: '🔴 Alta',  value: 'alta'  as const },
          { label: '🟡 Média', value: 'media' as const },
          { label: '🟢 Baixa', value: 'baixa' as const },
        ],
        { placeHolder: 'Nova prioridade' }
      );
      if (!priorityPick) return;
      storage.editTodo(item.data.id, { priority: priorityPick.value });
      vscode.window.setStatusBarMessage(`🏷️ Prioridade atualizada!`, 3000);
    }

    if (action.value === 'category') {
      const categories = storage.getCategories();
      const categoryPick = await vscode.window.showQuickPick(
        categories.map(c => ({ label: c.label, id: c.id })),
        { placeHolder: 'Nova categoria' }
      );
      if (!categoryPick) return;
      storage.editTodo(item.data.id, { categoryId: categoryPick.id });
      vscode.window.setStatusBarMessage(`📁 Categoria atualizada!`, 3000);
    }

    provider.refresh();
  });

  // ── EDIT CATEGORY ─────────────────────────────────────────
  const editCategory = vscode.commands.registerCommand('todo.editCategory', async (item: CategoryItem) => {
    if (!(item instanceof CategoryItem)) return;
    const newLabel = await vscode.window.showInputBox({
      prompt: 'Novo nome da categoria',
      value: item.data.label,
      validateInput: v => v.trim() ? null : 'O nome não pode ser vazio',
    });
    if (!newLabel || newLabel.trim() === item.data.label) return;
    storage.editCategory(item.data.id, newLabel.trim());
    provider.refresh();
    vscode.window.setStatusBarMessage(`📁 Categoria renomeada!`, 3000);
  });

  // ── DELETE TASK / CATEGORY ────────────────────────────────
  const deleteItem = vscode.commands.registerCommand('todo.deleteItem', async (item: TodoItem | CategoryItem) => {
    if (item instanceof TodoItem) {
      const confirm = await vscode.window.showWarningMessage(
        `Deletar "${item.data.label}"?`,
        { modal: true },
        'Deletar'
      );
      if (confirm !== 'Deletar') return;
      storage.deleteTodo(item.data.id);
      provider.refresh();
      vscode.window.setStatusBarMessage(`🗑️ Task deletada`, 3000);
    } else if (item instanceof CategoryItem) {
      const confirm = await vscode.window.showWarningMessage(
        `Deletar categoria "${item.data.label}"? As tasks serão movidas para Geral.`,
        { modal: true },
        'Deletar'
      );
      if (confirm !== 'Deletar') return;
      storage.deleteCategory(item.data.id);
      provider.refresh();
      vscode.window.setStatusBarMessage(`🗑️ Categoria deletada`, 3000);
    }
  });

  // ── CLEAR COMPLETED ───────────────────────────────────────
  const clearCompleted = vscode.commands.registerCommand('todo.clearCompleted', async () => {
    const count = storage.getTodos().filter(t => t.completed).length;
    if (count === 0) {
      vscode.window.showInformationMessage('Nenhuma task concluída para limpar.');
      return;
    }
    const confirm = await vscode.window.showWarningMessage(
      `Remover ${count} task(s) concluída(s)?`,
      { modal: true },
      'Limpar'
    );
    if (confirm !== 'Limpar') return;
    const removed = storage.clearCompleted();
    provider.refresh();
    vscode.window.setStatusBarMessage(`🧹 ${removed} task(s) removida(s)`, 3000);
  });

  // ── ADD CATEGORY ──────────────────────────────────────────
  const addCategory = vscode.commands.registerCommand('todo.addCategory', async () => {
    const label = await vscode.window.showInputBox({
      prompt: 'Nome da categoria',
      placeHolder: 'Ex: 🚀 Sprint 42',
      validateInput: v => v.trim() ? null : 'O nome não pode ser vazio',
    });
    if (!label) return;
    storage.addCategory(label.trim());
    provider.refresh();
    vscode.window.setStatusBarMessage(`📁 Categoria "${label}" criada!`, 3000);
  });

  // ── STATUS BAR COUNTER ────────────────────────────────────
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBar.command = 'workbench.view.extension.todo-sidebar';

  function updateStatusBar() {
    const todos = storage.getTodos();
    const pending = todos.filter(t => !t.completed).length;
    const total = todos.length;
    statusBar.text = pending > 0
      ? `$(tasklist) ${pending} task${pending !== 1 ? 's' : ''} pendente${pending !== 1 ? 's' : ''}`
      : `$(check-all) Tudo concluído!`;
    statusBar.tooltip = `${total} tasks no total — clique para abrir`;
    statusBar.show();
  }

  provider.onDidChangeTreeData(() => updateStatusBar());
  updateStatusBar();

  context.subscriptions.push(
    treeView,
    addItem,
    toggleItem,
    editItem,
    editCategory,
    deleteItem,
    clearCompleted,
    addCategory,
    statusBar
  );

  console.log('✅ My Todo List v2 activated!');
}

export function deactivate() {}
