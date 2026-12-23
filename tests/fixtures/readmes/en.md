# Fixture — tradução (inglês)

Par minúsculo para provar que o relatório de defasagem **detecta** o que falta.
Aqui faltam, de propósito, a seção `### Janela de manutenção` e o bloco do
`SYSTEM_UPDATE_WINDOW` que ela carrega.

## Install

```bash
bash vps-setup-kit/install.sh
```

## Updating

From the screen, when a new version exists.

```bash
bash vps-setup-kit/update.sh
```

## Tests

```bash
pnpm test:unit
```
