interface Field {
  path: string
  type: string
  example: string
}

/** Flattens a sample payload into its fields, so the response shape reads like a schema */
export function describeFields(value: unknown, prefix = ''): Field[] {
  if (Array.isArray(value)) {
    return value.length > 0 ? describeFields(value[0], `${prefix}[]`) : []
  }
  if (value === null || typeof value !== 'object') {
    return prefix
      ? [
          {
            path: prefix,
            type: value === null ? 'null' : typeof value,
            example: String(value),
          },
        ]
      : []
  }
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (Array.isArray(child)) {
      const nested = describeFields(child, path)
      return nested.length > 0 ? nested : [{ path, type: 'array', example: '[]' }]
    }
    return describeFields(child, path)
  })
}
