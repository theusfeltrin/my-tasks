# My Todo List — Extensão VS Code

Lista de tarefas pessoal integrada à sidebar do VS Code, com categorias, prioridades e persistência entre sessões.

## Funcionalidades

- ✅ Adicionar, editar, concluir e deletar tasks
- 📁 Organizar tasks em categorias
- 🔴🟡🟢 Prioridades (Alta, Média, Baixa)
- 💾 Persistência automática entre sessões
- 📊 Contador de tasks pendentes na status bar
- 🧹 Limpar todas as tasks concluídas de uma vez

## Como instalar e rodar em desenvolvimento

### Pré-requisitos
- Node.js 18+
- VS Code 1.80+

### Passos

```bash
# 1. Instalar dependências
npm install

# 2. Compilar o TypeScript
npm run compile

# Ou ficar observando mudanças automaticamente:
npm run watch
```

Depois, pressione `F5` no VS Code para abrir uma janela de extensão em modo debug.

## Como usar

### Abrir a sidebar
Clique no ícone de checklist na barra de atividades (lateral esquerda).

### Adicionar uma task
Clique no botão `+` no topo do painel. Você será guiado para:
1. Digitar o nome da task
2. Escolher a categoria
3. Definir a prioridade

### Concluir uma task
Clique diretamente na task para marcar/desmarcar como concluída.

### Editar ou deletar
Passe o mouse sobre a task para ver os ícones de editar (✏️) e deletar (🗑️).

### Adicionar categorias
Clique no ícone de pasta `+` no topo do painel.

### Limpar concluídas
Clique no ícone de vassoura 🧹 no topo do painel.

## Estrutura do projeto

```
todo-extension/
├── src/
│   ├── extension.ts      # Entry point, registro de comandos
│   ├── todoProvider.ts   # TreeDataProvider (lógica da sidebar)
│   ├── models.ts         # Classes TodoItem e CategoryItem
│   └── storage.ts        # Persistência via globalState
├── package.json          # Manifesto da extensão
└── tsconfig.json
```

## Publicar no marketplace (opcional)

```bash
npm install -g @vscode/vsce
vsce package        # gera um .vsix
vsce publish        # publica no marketplace (requer conta)
```
# my-tasks
