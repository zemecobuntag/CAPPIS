

export const evName = (state, id) => state.users.find((u) => u.id === id)?.name || 'Not assigned';
