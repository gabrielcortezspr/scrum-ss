# Pulse · Acompanhamento semanal

Ferramenta de acompanhamento de projetos por **semana ISO** (Week 49, Week 50…), pensada para uma reunião rápida de 15 minutos.

- **Quadro kanban** (A fazer, Em andamento, Bloqueado, Concluído) com arrastar e soltar.
- Cada **card** mostra o **projeto** (faixa colorida), os **responsáveis** e a **semana** (`W49`). Cards de semanas anteriores ainda abertos aparecem marcados (`↩ W48`).
- **Pendências** com responsável e **registro** das atualizações de cada card.
- **Reunião** com cronômetro, pauta agrupada por projeto e resumo ao final.
- **Projetos**: indicadores por projeto e **linha do tempo** com a evolução semana a semana.
- **Histórico** consolidado por semana, com responsáveis e reuniões. Resumos podem ser copiados para e-mail ou chat.

## Como rodar (Windows)

1. Ter o **Python 3** instalado (marcando *Add python.exe to PATH* na instalação).
2. Dar dois cliques em **`iniciar.bat`**.

Na primeira execução é criado o ambiente virtual `.venv`. Em seguida o servidor sobe e o navegador abre em `http://localhost:8765`. Mantenha a janela do terminal aberta durante o uso.

- **`iniciar-rede.bat`**: libera o acesso para outras pessoas da rede pelo IP exibido no terminal (ex.: `http://192.168.0.10:8765`). Na primeira vez o Windows pode solicitar permissão no firewall: permita em *rede privada*. Todos veem e editam o mesmo quadro, sincronizado a cada poucos segundos.
- Os dados ficam em **`dados/varal.json`**, com cópia diária em `dados/backups/` (últimas 60).
- Não há dependências externas: o servidor usa apenas a biblioteca padrão do Python.

> Também é possível abrir o `index.html` diretamente, sem servidor. Nesse caso os dados ficam salvos apenas naquele navegador.

## Cadastros padrão

Edite **`config.js`** com as pessoas e os projetos da equipe:

```js
pessoas:  [ { nome: 'Ana', cor: 'azul' }, { nome: 'Bruno', cor: 'rosa' } ],
projetos: [ { nome: 'Portal', cor: 'indigo' }, { nome: 'App', cor: 'ciano' } ],
```

Também é possível ajustar pela interface em **Pessoas e projetos**.

## Atalhos

`N` novo card · `Esc` fecha painéis · `←` `→` navegam na reunião · `Enter` salva pendências e registros.

## Backup

**Dados e backup › Exportar / Importar** gera e restaura um arquivo `.json`. Para migrar de computador, também basta copiar a pasta `dados/`.
