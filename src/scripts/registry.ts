import { createRegistry, type ProjectView } from '../lib/registry'

export const registry = createRegistry()

let projects: Promise<ProjectView[]> | undefined

/** Every project, read once per visit; a failed read is retried on the next ask. */
export function allProjects(): Promise<ProjectView[]> {
	projects ??= registry.searchProjects().catch((err: unknown) => {
		projects = undefined
		throw err
	})
	return projects
}
