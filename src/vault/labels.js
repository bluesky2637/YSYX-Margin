export const describeBytes = (n) =>
  n >= 1048576
    ? (n / 1048576).toFixed(2) + ' MB'
    : n >= 1024
      ? (n / 1024).toFixed(1) + ' KB'
      : (n || 0) + ' B'
export const when = (t) => (t ? new Date(t).toLocaleString('zh-CN', { hour12: false }) : '尚无备份')
