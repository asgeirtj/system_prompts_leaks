export const CELLS = {
  usual: { small: [179, 204], wide: [374, 204], tall: [179, 419], large: [374, 419] },
  least: { small: [130, 160], wide: [250, 160], tall: [130, 280], large: [250, 280] },
  high: { small: [130, 279], wide: [250, 279], tall: [130, 574], large: [349, 574] },
  flat: { small: [249, 160], wide: [269, 99], tall: [249, 280], large: [250, 480] },
  between: { small: [150, 200], wide: [300, 200], tall: [150, 340], large: [672, 304] },
  most: { small: [249, 279], wide: [926, 279], tall: [249, 700], large: [700, 700] },
};

export const sizesOf = (cells = 'usual') => Object.entries(CELLS[cells]).map(([family, [width, height]]) => ({ family, width, height }));
