// Describes every public export of the library, for llms.txt, from the source itself.
import { basename, join } from 'node:path'
import ts from 'typescript'

const root = join(import.meta.dirname, '..')
const src = join(root, 'src')

/** An import path, and the file with its exports. */
export type Entry = readonly [importPath: string, file: string]

/** The start of llms.txt explains those that matter. The others are for special cases. */
const hiddenBaseProps =
  /^(className|style|render|children|ref|id|onClick|actionsRef|handle|triggerId|defaultTriggerId|payload|onOpenChangeComplete|aria-.*)$/

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim()
const code = (text: string) => `\`${text}\``
/** Leaves out the brackets that a function type needs only in a union. */
function unwrap(text: string): string {
  if (!text.startsWith('(')) return text
  let depth = 0
  for (const [index, character] of [...text].entries()) {
    if (character === '(') depth++
    if (character === ')') depth--
    if (depth === 0) return index === text.length - 1 ? text.slice(1, -1) : text
  }
  return text
}
const pascal = (name: string) => name.replace(/(?:^|-)(\w)/g, (_, letter) => letter.toUpperCase())
const codeBlock = (text: string) => `\`\`\`ts\n${text}\n\`\`\``

export interface Reference {
  /** The entries in the order given, each with its modules and their exports. */
  text: string
  /** The props that choose a variant and so also take `null`, by component. */
  variantProps: ReadonlyMap<string, readonly string[]>
}

export function renderReference(
  entries: readonly Entry[],
  readFile: (path: string) => string | undefined = ts.sys.readFile,
): Reference {
  const variantProps = new Map<string, string[]>()
  const { config } = ts.readConfigFile(join(root, 'tsconfig.json'), ts.sys.readFile)
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, root)
  const host = ts.createCompilerHost(options)
  Object.assign(host, { readFile, fileExists: (path: string) => readFile(path) !== undefined })
  const program = ts.createProgram(
    entries.map(([, file]) => join(root, file)),
    options,
    host,
  )
  const checker = program.getTypeChecker()

  const resolve = (symbol: ts.Symbol) =>
    symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
  const declarationOf = (symbol: ts.Symbol) => symbol.valueDeclaration ?? symbol.declarations?.[0]
  const fileOf = (symbol: ts.Symbol) => declarationOf(symbol)?.getSourceFile().fileName ?? ''
  const isOwn = (symbol: ts.Symbol) => fileOf(symbol).startsWith(`${src}/`)
  const describe = (symbol: ts.Symbol) =>
    oneLine(ts.displayPartsToString(symbol.getDocumentationComment(checker)))
  const symbolAt = (node: ts.Node) => {
    const symbol = checker.getSymbolAtLocation(node)
    return symbol && resolve(symbol)
  }

  const exportsOf = (file: string) => {
    const symbol = checker.getSymbolAtLocation(program.getSourceFile(join(root, file)) as ts.Node)
    if (!symbol) throw new Error(`${file} exports nothing`)
    return checker.getExportsOfModule(symbol)
  }
  const publicNames = new Map(
    entries.flatMap(([, file]) =>
      exportsOf(file).map((symbol) => [resolve(symbol), symbol.name] as const),
    ),
  )

  /** Prints a node on one line. A multi-line one gets the semicolons that its lines go without. */
  const printer = ts.createPrinter({ removeComments: true })
  const print = (node: ts.Node, at = node.getSourceFile()) =>
    oneLine(printer.printNode(ts.EmitHint.Unspecified, node, at))
      .replace(/\( /g, '(')
      .replace(/,? \)/g, ')')
      .replace(/, \}/g, ' }')
      .replace(/; \}/g, ' }')

  /** Prints a type of Base UI, with the members of a union always in the same order. */
  function printType(type: ts.Type, at: ts.Node): string {
    const flags =
      ts.NodeBuilderFlags.NoTruncation |
      ts.NodeBuilderFlags.UseAliasDefinedOutsideCurrentScope |
      ts.NodeBuilderFlags.UseSingleQuotesForStringLiteralType
    const source = at.getSourceFile()
    const isEmpty = (text: string) => /^(null|undefined|void)$/.test(text)
    const { factory } = ts
    const normalize: ts.TransformerFactory<ts.Node> = (context) => {
      const visit = (original: ts.Node): ts.Node => {
        const node = ts.visitEachChild(original, visit, context)
        if (ts.isTypeReferenceNode(node) && /EventDetails\b/.test(print(node.typeName, source)))
          return factory.createTypeReferenceNode('EventDetails')
        if (!ts.isUnionTypeNode(node)) return node
        const members = node.types.map((member) => ({ member, text: print(member, source) }))
        members.sort(
          (a, b) => Number(isEmpty(a.text)) - Number(isEmpty(b.text)) || (a.text < b.text ? -1 : 1),
        )
        return factory.createUnionTypeNode(members.map(({ member }) => member))
      }
      return (node) => visit(node)
    }
    // An alias such as `Orientation` says less than its values.
    const members = type.isUnion() ? type.types : []
    const literals = members.filter((member) => member.isStringLiteral())
    const others = members.filter((member) => !member.isStringLiteral())
    if (literals.length > 0 && others.every(({ flags }) => flags & ts.TypeFlags.Undefined))
      return [
        ...literals.map(({ value }) => `'${value}'`).sort(),
        ...others.map(() => 'undefined'),
      ].join(' | ')
    const node = checker.typeToTypeNode(type, at, flags)
    if (!node) throw new Error('A type cannot be printed')
    const [result] = ts.transform(node, [normalize]).transformed
    return print(result as ts.Node, source)
  }

  /** The `variants` and `defaultVariants` of a `cva()` call that a name stands for. */
  function variantsOf(declaration: ts.Node | undefined) {
    if (!declaration || !ts.isVariableDeclaration(declaration)) return
    const call = declaration.initializer
    if (!call || !ts.isCallExpression(call) || call.expression.getText() !== 'cva') return
    const options = call.arguments[1]
    const object = (name: string) => {
      if (!options || !ts.isObjectLiteralExpression(options)) return []
      const property = options.properties.find((candidate) => candidate.name?.getText() === name)
      return property && ts.isPropertyAssignment(property)
        ? [...(property.initializer as ts.ObjectLiteralExpression).properties]
        : []
    }
    const defaults = object('defaultVariants').map((property) => [
      property.name?.getText(),
      (property as ts.PropertyAssignment).initializer.getText(),
    ])
    return {
      names: object('variants').map(({ name }) => name?.getText() ?? ''),
      defaults: Object.fromEntries(defaults) as Record<string, string>,
    }
  }

  /** The keys of a variant, in the order of the source. */
  function variantType(property: ts.PropertyAssignment): string {
    const keys = (property.initializer as ts.ObjectLiteralExpression).properties.map(
      ({ name }) => name as ts.PropertyName,
    )
    const names = keys.map((key) => (ts.isIdentifier(key) ? `'${key.text}'` : key.getText()))
    return names.every((name) => /^'(true|false)'$/.test(name)) ? 'boolean' : names.join(' | ')
  }

  /** The defaults that a function gives to its props: its own, then those of its variants. */
  function defaultsOf(component: ts.FunctionDeclaration): Record<string, string> {
    const defaults: Record<string, string> = {}
    const visit = (node: ts.Node) => {
      const [argument] = ts.isCallExpression(node) ? node.arguments : []
      if (ts.isCallExpression(node) && argument && ts.isObjectLiteralExpression(argument)) {
        const variants = variantsOf(symbolAt(node.expression)?.valueDeclaration)
        for (const property of argument.properties) {
          const value = variants?.defaults[property.name?.getText() ?? '']
          if (value && ts.isShorthandPropertyAssignment(property))
            defaults[property.name.text] = value
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(component)
    const binding = component.parameters[0]?.name
    if (binding && ts.isObjectBindingPattern(binding))
      for (const { name, propertyName, initializer } of binding.elements) {
        const isLiteral =
          initializer &&
          (ts.isLiteralExpression(initializer) || /^(true|false)$/.test(initializer.getText()))
        const prop = (propertyName ?? name).getText()
        if (isLiteral) defaults[prop] = initializer.getText()
        else if (initializer) delete defaults[prop]
      }
    return defaults
  }

  /** What an element in JSX is, in words, and the public component if it is one. */
  function describeTag(tag: ts.JsxTagNameExpression) {
    if (ts.isIdentifier(tag) && /^[a-z]/.test(tag.text)) return { text: code(`<${tag.text}>`) }
    const [first = '', ...rest] = tag.getText().split('.')
    let start: ts.Node = tag
    while (ts.isPropertyAccessExpression(start)) start = start.expression
    const specifier = checker.getSymbolAtLocation(start)?.declarations?.[0]
    if (specifier && ts.isImportSpecifier(specifier)) {
      const from = (specifier.parent.parent.parent.moduleSpecifier as ts.StringLiteral).text
      const name = code([(specifier.propertyName ?? specifier.name).text, ...rest].join('.'))
      if (from.startsWith('@base-ui/')) return { text: `Base UI ${name}` }
      if (!from.startsWith('.') && !from.startsWith('@/'))
        return { text: `${name} of ${from}`, isForeign: true }
    }
    const component = symbolAt(start)
    return component && publicNames.has(component) ? { text: code(first), component } : undefined
  }

  /** What takes the props that a component does not use itself. */
  function targetOf(component: ts.FunctionDeclaration) {
    const parameter = component.parameters[0]?.name
    if (!parameter) return
    const rest = ts.isObjectBindingPattern(parameter)
      ? parameter.elements.find(({ dotDotDotToken }) => dotDotDotToken)?.name
      : parameter
    if (!rest) return
    let target: { text: string; isForeign?: boolean; component?: ts.Symbol } | undefined
    const visit = (node: ts.Node) => {
      if (target) return
      if (ts.isJsxSpreadAttribute(node) && node.expression.getText() === rest.getText())
        target = describeTag(node.parent.parent.tagName)
      else if (ts.isCallExpression(node) && node.expression.getText() === 'useRender') {
        const tag = code(`<${node.getText().match(/defaultTagName: '(\w+)'/)?.[1]}>`)
        const [options] = node.arguments
        const takesRender =
          options &&
          ts.isObjectLiteralExpression(options) &&
          options.properties.some(({ name }) => name?.getText() === 'render')
        target = { text: takesRender ? `${tag}, or the element in ${code('render')}` : tag }
      }
      ts.forEachChild(node, visit)
    }
    if (component.body) visit(component.body)
    return target
  }

  /** The names in each `Omit` of a type, which the component then does not take. */
  function omittedNames(node: ts.Node, props: ReadonlySet<string>): string[] {
    const names = new Set<string>()
    const visit = (child: ts.Node) => {
      const isOmit =
        (ts.isTypeReferenceNode(child) && child.typeName.getText() === 'Omit') ||
        (ts.isExpressionWithTypeArguments(child) && child.expression.getText() === 'Omit')
      const keys = isOmit ? (child.typeArguments?.[1]?.getText() ?? '') : ''
      for (const [, name = ''] of keys.matchAll(/'([^']+)'/g)) if (!props.has(name)) names.add(name)
      ts.forEachChild(child, visit)
    }
    visit(node)
    return [...names]
  }

  /** The type of another package's props that a component takes, as the source has it. */
  function foreignType(declaration: ts.Node | undefined): string {
    if (!declaration || !ts.isInterfaceDeclaration(declaration)) return ''
    const types = declaration.heritageClauses?.flatMap(({ types }) =>
      types.map((type) => print(type)),
    )
    return types ? `, with the props of ${code(types.join(' & '))}` : ''
  }

  function renderComponent(
    symbol: ts.Symbol,
    name: string,
    component: ts.FunctionDeclaration,
  ): string[] {
    const [parameter] = component.parameters
    const lines = [requireDescription(symbol, name)]
    if (!parameter?.type) return lines
    const defaults = defaultsOf(component)
    const target = targetOf(component)
    const propsType = checker.getTypeAtLocation(parameter)
    const props = checker.getPropertiesOfType(propsType)
    const typeSymbol = ts.isTypeReferenceNode(parameter.type)
      ? symbolAt(parameter.type.typeName)
      : undefined
    const typeDeclaration =
      typeSymbol && isOwn(typeSymbol) ? declarationOf(typeSymbol) : parameter.type
    if (typeSymbol && isOwn(typeSymbol)) lines.push(...[describe(typeSymbol)].filter(Boolean))

    const summary: string[] = []
    if (component.typeParameters) {
      const parameters = component.typeParameters.map((node) => node.getText()).join(', ')
      summary.push(`Type parameters: ${code(`<${parameters}>`)}.`)
    }
    const names = new Set(props.map(({ name }) => name))
    if (target) {
      const omitted = omittedNames(typeDeclaration ?? parameter.type, names)
      if (target.text.startsWith('`<') && !names.has('ref')) omitted.push('ref')
      const without = omitted.length > 0 ? `, without ${omitted.map(code).join(', ')}` : ''
      const foreign = target.isForeign ? foreignType(typeDeclaration) : ''
      summary.push(`Extends ${target.text}${foreign}${without}.`)
    } else {
      const taken = /[{\s]className\b/.test(parameter.name.getText())
      const className = props.find(({ name }) => name === 'className')
      const isListed = className && isOwn(className)
      summary.push(
        `Takes only the props below${taken && !isListed ? ` and ${code('className')}` : ''}.`,
      )
    }
    lines.push(summary.join(' '))

    const own: string[] = []
    const base: { name: string; text: string }[] = []
    for (const prop of props) {
      const { name } = prop
      const declaration = declarationOf(prop)
      if (declaration && ts.isPropertyAssignment(declaration))
        variantProps.set(symbol.name, [...(variantProps.get(symbol.name) ?? []), name])
      const doc = describe(prop)
      const optional = prop.flags & ts.SymbolFlags.Optional ? '?' : ''
      const value = /\bdefault\b/i.test(doc) ? undefined : defaults[name]
      const suffix = value === undefined ? '' : ` = ${value}`
      if (declaration && isOwn(prop)) {
        const isDocumented = ts.getJSDocCommentsAndTags(declaration).length > 0
        if (!isDocumented && /^(ref|className)$/.test(name)) continue
        // The other component's section lists its props. Only what differs matters here.
        const isOther = declaration.getSourceFile() !== component.getSourceFile()
        if (target?.component && isOther && !(name in defaults)) continue
        const type = (declaration as ts.PropertySignature).type
        const printed = type ? print(type) : variantType(declaration as ts.PropertyAssignment)
        const shown = optional ? unwrap(printed.replace(/ \| undefined$/, '')) : printed
        const variantDefault = ts.isPropertyAssignment(declaration)
          ? variantsOf(declaration.parent.parent.parent.parent.parent)?.defaults[name]
          : undefined
        const ending = suffix || (variantDefault && !doc ? ` = ${variantDefault}` : '')
        own.push(`- ${code(`${name}${optional}: ${shown}${ending}`)}${doc && ` ${doc}`}`)
      } else if (/\/@base-ui\//.test(fileOf(prop)) && !hiddenBaseProps.test(name)) {
        if (target?.component) continue
        const type = checker.getTypeOfSymbolAtLocation(prop, component)
        const shown = printType(type, component)
        const text = /^(initial|final)Focus$/.test(name)
          ? 'Focus'
          : optional
            ? unwrap(shown.replace(/ \| undefined$/, ''))
            : shown
        base.push({ name, text: code(`${name}${optional}: ${text}${suffix}`) })
      }
    }
    if (own.length > 0) lines.push(own.join('\n'))
    base.sort((a, b) => (a.name < b.name ? -1 : 1))
    if (base.length > 0) lines.push(`Base UI props: ${base.map(({ text }) => text).join(', ')}`)
    return lines
  }

  /** The declaration of a type, or of a function without its body. */
  function declare(symbol: ts.Symbol, name: string): string {
    const declaration = declarationOf(symbol)
    if (!declaration) throw new Error(`${name} has no declaration`)
    // `toast.close = () => {}` declares the left side.
    const assignment = declaration.parent
    const signature = ts.isBinaryExpression(assignment) ? assignment.right : declaration
    if (!ts.isFunctionLike(signature))
      return declaration
        .getText()
        .replace(/^export /, '')
        .replace(/^\s*\/\/.*\n/gm, '')
    const list = (nodes: ts.NodeArray<ts.Node> | undefined) =>
      nodes?.map((node) => print(node)).join(', ')
    const generics = signature.typeParameters ? `<${list(signature.typeParameters)}>` : ''
    const type = checker.getSignatureFromDeclaration(signature)
    const result =
      (signature.type && print(signature.type)) ??
      (type && checker.typeToString(type.getReturnType()))
    return `${name}${generics}(${list(signature.parameters)}): ${result}`
  }

  function requireDescription(symbol: ts.Symbol, name: string): string {
    const text = describe(symbol)
    if (!text) throw new Error(`${name} has no description. Add a JSDoc comment to it.`)
    return text
  }

  function renderFunction(symbol: ts.Symbol, name: string): string[] {
    const lines = [codeBlock(declare(symbol, name)), requireDescription(symbol, name)]
    const declaration = declarationOf(symbol)
    if (!declaration) return lines
    const attached = checker.getPropertiesOfType(
      checker.getTypeOfSymbolAtLocation(symbol, declaration),
    )
    for (const member of attached.filter(isOwn)) {
      const fullName = `${name}.${member.name}`
      lines.push(codeBlock(declare(member, fullName)), requireDescription(member, fullName))
    }
    return lines
  }

  /** The types in `src/` that public declarations name but no entry exports. */
  function unexportedTypes(symbols: readonly ts.Symbol[]): ts.Symbol[] {
    const found = new Set<ts.Symbol>()
    const visit = (node: ts.Node) => {
      const name = ts.isTypeReferenceNode(node)
        ? node.typeName
        : ts.isExpressionWithTypeArguments(node)
          ? node.expression
          : undefined
      const symbol = name && symbolAt(name)
      const isType = symbol && symbol.flags & (ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Interface)
      if (isType && isOwn(symbol) && !publicNames.has(symbol) && !found.has(symbol)) {
        found.add(symbol)
        symbol.declarations?.forEach(visit)
      }
      ts.forEachChild(node, visit)
    }
    for (const declaration of symbols.flatMap((symbol) => symbol.declarations ?? []))
      if (ts.isFunctionDeclaration(declaration)) {
        for (const parameter of declaration.parameters) visit(parameter)
        if (declaration.type) visit(declaration.type)
      } else if (!ts.isVariableDeclaration(declaration)) visit(declaration)
    return [...found]
  }

  const isComponent = (name: string, declaration: ts.Node | undefined) =>
    /^[A-Z]/.test(name) && !!declaration && ts.isFunctionDeclaration(declaration)

  function renderModule(path: string, exported: readonly ts.Symbol[]): string[] {
    const title = pascal(basename(path))
    const items = exported
      .map((symbol) => ({ name: symbol.name, symbol: resolve(symbol) }))
      .map((item) => ({ ...item, declaration: declarationOf(item.symbol) }))
    if (!items.every(({ symbol }) => isOwn(symbol))) {
      const names = items.map(({ name }) => name).join(', ')
      return [
        `## ${title}`,
        `Re-exported from ${code(path)}, which documents them.`,
        `### ${names}`,
      ]
    }
    items.sort((a, b) => (a.declaration?.pos ?? 0) - (b.declaration?.pos ?? 0))
    const components = items.filter(({ name, declaration }) => isComponent(name, declaration))
    const main = components.find(({ name }) => name === title) ?? components[0]

    /** The exported type of a component's props, which is described with the component. */
    const propsOf = (declaration: ts.Node | undefined) => {
      const type = declaration && (declaration as ts.FunctionDeclaration).parameters[0]?.type
      const symbol = type && ts.isTypeReferenceNode(type) && symbolAt(type.typeName)
      return items.find((item) => item.symbol === symbol)
    }
    const attached = new Set(components.map(({ declaration }) => propsOf(declaration)?.name))
    const ordered = main ? [main, ...items.filter((item) => item !== main)] : items
    const lines = [`## ${title}`]
    for (const { name, symbol, declaration } of ordered) {
      const variants = variantsOf(declaration)
      if (isComponent(name, declaration)) {
        const names = [name, propsOf(declaration)?.name].filter(Boolean).join(', ')
        const component = declaration as ts.FunctionDeclaration
        lines.push(`### ${names}`, ...renderComponent(symbol, name, component))
      } else if (variants) {
        const call = `${name}({ ${[...variants.names, 'className'].join(', ')} })`
        const component = pascal(name.replace(/Variants$/, ''))
        lines.push(`### ${name}`, `${code(call)} returns the classes of ${code(component)}.`)
      } else if (symbol.flags & ts.SymbolFlags.Function) {
        lines.push(`### ${name}`, ...renderFunction(symbol, name))
      } else if (!(symbol.flags & ts.SymbolFlags.Value)) {
        if (attached.has(name)) continue
        const doc = describe(symbol)
        lines.push(`### ${name}`, ...(doc ? [doc] : []), codeBlock(declare(symbol, name)))
      } else throw new Error(`${name} is neither a component, a function, variants nor a type`)
    }
    const unexported = unexportedTypes(items.map(({ symbol }) => symbol))
    if (unexported.length > 0) {
      const texts = unexported.map((symbol) => {
        const doc = describe(symbol)
        return `${doc && `/** ${doc} */\n`}${declare(symbol, symbol.name)}`
      })
      lines.push('Named above, but not exported:', codeBlock(texts.join('\n\n')))
    }
    return lines
  }

  const parts = entries.flatMap(([importPath, file]) => {
    const modules = new Map<string, ts.Symbol[]>()
    for (const symbol of exportsOf(file)) {
      const specifier = symbol.declarations?.[0]
      const from = specifier && ts.isExportSpecifier(specifier) && specifier.parent.parent
      if (!from || !from.moduleSpecifier) throw new Error(`${file} declares ${symbol.name} itself`)
      const path = (from.moduleSpecifier as ts.StringLiteral).text
      modules.set(path, [...(modules.get(path) ?? []), symbol])
    }
    return [
      `# Exports of ${importPath}`,
      ...[...modules].flatMap(([path, symbols]) => renderModule(path, symbols)),
    ]
  })
  return { text: parts.join('\n\n'), variantProps }
}
