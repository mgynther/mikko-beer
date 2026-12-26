import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Holds the class names of the stylesheets and of the components together: a
// class a component uses is defined in a stylesheet, and a class a stylesheet
// defines is used and named in Pascal case.
//
// Only what is written in a className attribute is seen, also when it is
// written as a condition or a template there. A class name put together
// elsewhere and passed in as a variable is neither checked nor counted as a
// use of the class.
//
// The files are read again for every file checked rather than once, because an
// editor keeps this module loaded while the files change.

const root = join(import.meta.dirname, '..')

const pascalCase = /^[A-Z][A-Za-z0-9]*$/

function readAll(pattern) {
  return globSync(pattern, { cwd: root }).map((file) =>
    readFileSync(join(root, file), 'utf8'),
  )
}

// Stands for an interpolated value in a class name. It ends the names of a
// scale, such as those of the ratings, and is taken to be a number so that
// Rating${rating} is a use of Rating7 but not of RatingSlider.
const interpolated = '#'

// The class names in the source of an attribute value.
function usedNames(source) {
  const names = []
  const withoutInterpolations = source.replaceAll(
    /\$\{([^}]*)\}/g,
    (_, expression) => {
      names.push(...usedNames(expression))
      return interpolated
    },
  )
  for (const [, , text] of withoutInterpolations.matchAll(/(['"`])(.*?)\1/gs)) {
    names.push(...text.split(/\s+/))
  }
  return names.filter((name) => name !== '' && name !== interpolated)
}

function isUseOf(used, defined) {
  if (!used.endsWith(interpolated)) return used === defined
  const prefix = used.slice(0, -interpolated.length)
  return (
    defined.startsWith(prefix) && /^\d+$/.test(defined.slice(prefix.length))
  )
}

// The source from an opening brace to the one closing it.
function braced(source) {
  let depth = 0
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '{') depth++
    if (source[i] === '}') depth--
    if (depth === 0) return source.slice(0, i + 1)
  }
  return source
}

function attributeValues(source) {
  return [...source.matchAll(/\bclass(?:Name)?=(?=(['"{]))/g)].map((match) => {
    const value = source.slice(match.index + match[0].length)
    return match[1] === '{'
      ? braced(value)
      : value.slice(0, value.indexOf(match[1], 1) + 1)
  })
}

// The class names in the selectors of a stylesheet, with where they are.
// Comments are blanked rather than removed to keep the positions.
function definedNames(css) {
  const withoutComments = css.replaceAll(/\/\*.*?\*\//gs, (comment) =>
    comment.replaceAll(/[^\n]/g, ' '),
  )
  return [...withoutComments.matchAll(/[^{};]+(?=\{)/g)].flatMap((selector) =>
    [...selector[0].matchAll(/\.([A-Za-z_-][\w-]*)/g)].map((match) => {
      const before = css.slice(0, selector.index + match.index)
      return {
        name: match[1],
        line: before.split('\n').length,
        column: before.length - before.lastIndexOf('\n'),
      }
    }),
  )
}

function stylesheetProblem(name, used) {
  if (!pascalCase.test(name)) {
    return `Name the class ${name} in Pascal case, without dashes.`
  }
  if (!used.some((other) => isUseOf(other, name))) {
    return `No className uses the class ${name}. Remove its rules.`
  }
  return undefined
}

const defined = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      undefinedClass: 'No stylesheet under src/ defines the class {{name}}.',
    },
  },
  create: (context) => ({
    'JSXAttribute[name.name="className"]': (node) => {
      if (node.value === null) return
      const definitions = readAll('src/**/*.css').flatMap(definedNames)
      for (const name of usedNames(context.sourceCode.getText(node.value))) {
        if (!definitions.some((definition) => isUseOf(name, definition.name))) {
          context.report({
            node,
            messageId: 'undefinedClass',
            data: { name: name.replace(interpolated, '<number>') },
          })
        }
      }
    },
  }),
}

// ESLint has no parser for CSS of its own. A processor is handed the text of
// a file and may report on it without giving ESLint anything to parse.
const stylesheets = new Map()
const stylesheet = {
  meta: { name: 'css-class-names/stylesheet' },
  preprocess: (text, filename) => {
    stylesheets.set(filename, text)
    return []
  },
  postprocess: (_, filename) => {
    const text = stylesheets.get(filename)
    stylesheets.delete(filename)
    const used = [...readAll('src/**/*.tsx'), ...readAll('index.html')]
      .flatMap(attributeValues)
      .flatMap(usedNames)
    return definedNames(text).flatMap(({ name, line, column }) => {
      const message = stylesheetProblem(name, used)
      return message === undefined
        ? []
        : [
            {
              ruleId: 'css-class-names/stylesheet',
              severity: 2,
              message,
              line,
              column,
            },
          ]
    })
  },
}

export default {
  rules: { defined },
  processors: { stylesheet },
}
