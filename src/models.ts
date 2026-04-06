import * as vscode from 'vscode';

export type Priority = 'alta' | 'media' | 'baixa';

export interface TodoData {
  id: string;
  label: string;
  notes: string;
  completed: boolean;
  categoryId: string;
  priority: Priority;
  createdAt: string;
  completedAt?: string;
}

export interface CategoryData {
  id: string;
  label: string;
}

export class TodoItem extends vscode.TreeItem {
  constructor(
    public readonly data: TodoData,
    public readonly categoryLabel: string
  ) {
    // If task has notes, make it expandable to show the note as a child
    const collapsible = data.notes
      ? vscode.TreeItemCollapsibleState.Collapsed
      : vscode.TreeItemCollapsibleState.None;

    super(data.label, collapsible);

    this.contextValue = 'todoItem';
    this.id = data.id;

    const priorityIcon = {
      alta: '🔴',
      media: '🟡',
      baixa: '🟢',
    }[data.priority];

    const notesHint = data.notes ? '  $(note)' : '';

    if (data.completed) {
      this.label = data.label;
      this.description = `✓ concluída${notesHint}`;
      this.iconPath = new vscode.ThemeIcon('pass', new vscode.ThemeColor('testing.iconPassed'));
    } else {
      this.label = data.label;
      this.description = `${priorityIcon} ${data.priority}${notesHint}`;
      this.iconPath = new vscode.ThemeIcon('circle-large-outline', new vscode.ThemeColor('foreground'));
    }

    // Rich tooltip showing all info on hover
    const tooltip = new vscode.MarkdownString('', true);
    tooltip.isTrusted = true;
    tooltip.appendMarkdown(`**${data.label}**\n\n`);
    if (data.notes) {
      tooltip.appendMarkdown(`> ${data.notes.replace(/\n/g, '\n> ')}\n\n`);
    }
    tooltip.appendMarkdown(`---\n`);
    tooltip.appendMarkdown(`- **Prioridade:** ${priorityIcon} ${data.priority}\n`);
    tooltip.appendMarkdown(`- **Status:** ${data.completed ? '✅ Concluída' : '⏳ Pendente'}\n`);
    tooltip.appendMarkdown(`- **Criada em:** ${new Date(data.createdAt).toLocaleString('pt-BR')}\n`);
    if (data.completed && data.completedAt) {
      tooltip.appendMarkdown(`- **Concluída em:** ${new Date(data.completedAt).toLocaleString('pt-BR')}\n`);
    }
    this.tooltip = tooltip;

    // Only set click-to-toggle if task has no notes (no expand/collapse conflict)
    if (!data.notes) {
      this.command = {
        command: 'todo.toggleItem',
        title: 'Toggle',
        arguments: [this],
      };
    }
  }
}

// Shown as a child of TodoItem when the task has notes
export class TodoNoteItem extends vscode.TreeItem {
  constructor(public readonly parentId: string, note: string) {
    super('', vscode.TreeItemCollapsibleState.None);
    this.id = `note_${parentId}`;
    this.contextValue = 'todoNote';
    this.description = note;
    this.iconPath = new vscode.ThemeIcon('comment', new vscode.ThemeColor('editorLineNumber.foreground'));
    this.tooltip = new vscode.MarkdownString(`**Anotação:**\n\n${note}`);
  }
}

export class CategoryItem extends vscode.TreeItem {
  constructor(
    public readonly data: CategoryData,
    public readonly itemCount: number,
    public readonly pendingCount: number
  ) {
    super(data.label, vscode.TreeItemCollapsibleState.Expanded);
    this.contextValue = 'category';
    this.id = `cat_${data.id}`;
    this.description = `${pendingCount} pendente${pendingCount !== 1 ? 's' : ''} / ${itemCount} total`;
    this.iconPath = new vscode.ThemeIcon('folder', new vscode.ThemeColor('symbolIcon.folderForeground'));

    const tooltip = new vscode.MarkdownString('', true);
    tooltip.appendMarkdown(`**${data.label}**\n\n`);
    tooltip.appendMarkdown(`- ${itemCount} task${itemCount !== 1 ? 's' : ''} no total\n`);
    tooltip.appendMarkdown(`- ${pendingCount} pendente${pendingCount !== 1 ? 's' : ''}\n`);
    tooltip.appendMarkdown(`- ${itemCount - pendingCount} concluída${(itemCount - pendingCount) !== 1 ? 's' : ''}\n`);
    this.tooltip = tooltip;
  }
}
