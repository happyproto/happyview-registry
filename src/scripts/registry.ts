import { createRegistry, type ProjectType, type ProjectView } from '../lib/registry'

export const registry = createRegistry()

const lists: Partial<Record<ProjectType, Promise<ProjectView[]>>> = {}

/** Every plugin, or every template, read once per visit; a failed read is retried on the next ask. */
export function allProjects(type: ProjectType = 'plugin'): Promise<ProjectView[]> {
	lists[type] ??= registry.searchProjects(type).catch((err: unknown) => {
		delete lists[type]
		throw err
	})
	return lists[type]
}
