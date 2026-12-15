import { tile } from './tile'
onmessage = (e) => {
  let { seed, i, j, l } = e.data,
    data = tile(seed, i, j, l)
  postMessage(
    { ...e.data, data },
    {
      transfer: [
        data.pos.buffer,
        data.col.buffer,
        data.shade.buffer,
        data.idx.buffer,
      ],
    },
  )
}
