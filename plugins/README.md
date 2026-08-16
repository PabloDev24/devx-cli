# DevX CLI — Plugins

This directory is reserved for DevX plugin installations.

## Plugin Development

Plugins are npm packages with the prefix `devx-plugin-`.

Install a plugin:
```bash
dx plugin install <name>
```

Plugins can register new `dx` commands by exporting a `register(program)` function.
