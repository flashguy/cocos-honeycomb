import { _decorator, Enum, v2, Vec2 } from 'cc';
import { IPlacement } from '../placements/IPlacement';
import { Location } from '../enums/Location';
const { ccclass } = _decorator;

export enum SplitDistanceMetric
{
    MANHATTAN,
    CHEBYSHEV,
}
Enum(SplitDistanceMetric);

@ccclass('ShapeSplitter')
export class ShapeSplitter
{
    public static splitByDiagonal(shape:IPlacement[], cols:number, rows:number, startCorner:Location = Location.LB):IPlacement[][]
    {
        const diagonals:IPlacement[][] = [];
        const totalDiagonals:number = rows + cols - 1;
        let row:number;
        let col:number;
        
        for (let d = 0; d < totalDiagonals; d++)
        {
            const diagonal:IPlacement[] = [];
            
            switch (startCorner)
            {
                case Location.LB:
                {
                    row = Math.max(0, d - cols + 1);
                    col = Math.min(d, cols - 1);
                    
                    while (row < rows && col >= 0)
                    {
                        diagonal.push(shape[row * cols + col]);
                        row++;
                        col--;
                    }
                    break;
                }
                case Location.RB:
                {
                    row = Math.max(0, d - cols + 1);
                    col = cols - 1 - Math.min(d, cols - 1);
                    
                    while (row < rows && col < cols)
                    {
                        diagonal.push(shape[row * cols + col]);
                        row++;
                        col++;
                    }
                    break;
                }
                case Location.LT:
                {
                    row = rows - 1 - Math.max(0, d - cols + 1);
                    col = Math.min(d, cols - 1);

                    while (row >= 0 && col >= 0)
                    {
                        diagonal.push(shape[row * cols + col]);
                        row--;
                        col--;
                    }
                    break;
                }
                case Location.RT:
                {
                    row = rows - 1;
                    col = cols - 1 - d;
                    
                    if (col < 0)
                    {
                        row = rows - 1 + col;
                        col = 0;
                    }
                    
                    while (row >= 0 && col < cols)
                    {
                        const index = row * cols + col;

                        if (index >= 0 && index < shape.length)
                            diagonal.push(shape[index]);
                        
                        row--;
                        col++;
                    }
                    break;
                }
            }
            
            diagonals.push(diagonal);
        }
        
        return diagonals;
    }

    public static splitBySide(shape:IPlacement[], cols:number, rows:number, startSide:Location = Location.B):IPlacement[][]
    {
        const side:IPlacement[][] = [];

        switch (startSide)
        {
            case Location.T:
            {
                for (let row = rows - 1; row >= 0; row--)
                {
                    const line:IPlacement[] = [];
                    for (let col = 0; col < cols; col++)
                    {
                        line.push(shape[row * cols + col]);
                    }
                    side.push(line);
                }
                break;
            }
            case Location.B:
            {
                for (let row = 0; row < rows; row++)
                {
                    const line:IPlacement[] = [];
                    for (let col = 0; col < cols; col++)
                    {
                        line.push(shape[row * cols + col]);
                    }
                    side.push(line);
                }
                break;
            }
            case Location.L:
            {
                for (let col = 0; col < cols; col++)
                {
                    const line:IPlacement[] = [];
                    for (let row = rows - 1; row >= 0; row--)
                    {
                        line.push(shape[row * cols + col]);
                    }
                    side.push(line);
                }
                break;
            }
            case Location.R:
            {
                for (let col = cols - 1; col >= 0; col--)
                {
                    const line:IPlacement[] = [];
                    for (let row = rows - 1; row >= 0; row--)
                    {
                        line.push(shape[row * cols + col]);
                    }
                    side.push(line);
                }
                break;
            }
        }

        return side;
    }

    public static splitByConcentricRings(shape:IPlacement[], cols:number, rows:number, fromCenter:boolean = true):IPlacement[][]
    {
        const rings:IPlacement[][] = [];
        const maxRing:number = Math.floor(Math.min(cols, rows) / 2);

        for (let ring = 0; ring <= maxRing; ring++)
        {
            const line:IPlacement[] = [];

            for (let r = ring; r < rows - ring; r++)
            {
                for (let c = ring; c < cols - ring; c++)
                {
                    // только граница кольца
                    if (r === ring || r === rows - ring - 1 || c === ring || c === cols - ring - 1)
                        line.push(shape[r * cols + c]);
                }
            }

            rings.push(line);
        }

        return fromCenter ? rings.reverse() : rings;
    }

    public static splitByChessboard(shape:IPlacement[], cols:number, rows:number):IPlacement[][]
    {
        const black:IPlacement[] = [];
        const white:IPlacement[] = [];

        for (let r = 0; r < rows; r++)
        {
            for (let c = 0; c < cols; c++)
            {
                const cell:IPlacement = shape[r * cols + c];

                if ((r + c) % 2 === 0)
                    black.push(cell);
                else
                    white.push(cell);
            }
        }

        return [black, white];
    }

    /**
     * Группирует ячейки по «манхэттенскому расстоянию» от указанной точки (угла/центра). Идеально для «волновых» эффектов.
     * @param shape 
     * @param cols 
     * @param rows 
     * @param origin 
     * @param metric 
     * @returns 
     */
    public static splitByDistanceFrom(shape:IPlacement[], cols:number, rows:number, origin:Vec2 = v2(0, 0), metric:SplitDistanceMetric = SplitDistanceMetric.MANHATTAN):IPlacement[][]
    {
        const map:Map<number, IPlacement[]> = new Map<number, IPlacement[]>();

        for (let r = 0; r < rows; r++)
        {
            for (let c = 0; c < cols; c++)
            {
                const d = metric === SplitDistanceMetric.MANHATTAN
                    ? Math.abs(c - origin.x) + Math.abs(r - origin.y)
                    : Math.max(Math.abs(c - origin.x), Math.abs(r - origin.y));

                if (!map.has(d))
                    map.set(d, []);

                map.get(d)!.push(shape[r * cols + c]);
            }
        }

        return Array.from(map.keys()).sort((a, b) => a - b).map(k => map.get(k)!);
    }

    public static splitByBorder(shape:IPlacement[], cols:number, rows:number):IPlacement[][]
    {
        const border:IPlacement[] = [];
        const inner:IPlacement[] = [];

        for (let r = 0; r < rows; r++)
        {
            for (let c = 0; c < cols; c++)
            {
                const cell:IPlacement = shape[r * cols + c];

                if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1)
                    border.push(cell);
                else
                    inner.push(cell);
            }
        }

        return [border, inner];
    }

    public static splitByQuadrants(shape:IPlacement[], cols:number, rows:number):IPlacement[][]
    {
        const midC:number = Math.ceil(cols / 2);
        const midR:number = Math.ceil(rows / 2);

        const quadrants:IPlacement[][] = [[], [], [], []]; // LT, RT, LB, RB

        for (let r = 0; r < rows; r++)
        {
            for (let c = 0; c < cols; c++)
            {
                const cell:IPlacement = shape[r * cols + c];
                const qi:number = (r < midR ? 0 : 2) + (c < midC ? 0 : 1);

                quadrants[qi].push(cell);
            }
        }

        return quadrants;
    }

    public static splitByRandom(shape:IPlacement[], groupCount:number, seed = 1):IPlacement[][]
    {
        // Простой LCG, чтобы результат был детерминированным
        let s:number = seed >>> 0;
        const rand = () => (s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff;

        const groups:IPlacement[][] = Array.from({ length: groupCount }, () => []);
        const shuffled = [...shape];

        for (let i = shuffled.length - 1; i > 0; i--)
        {
            const j = Math.floor(rand() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }

        shuffled.forEach((cell, i) => groups[i % groupCount].push(cell));

        return groups;
    }

    /**
     * произвольный порядок обхода (универсальный)
     * @param shape 
     * @param cols 
     * @param rows 
     * @param order 
     * @param groupSize 
     * @returns 
     */
    public static splitByOrder(shape:IPlacement[], cols:number, rows:number, order:(r:number, c:number) => number, groupSize = 1):IPlacement[][]
    {
        const indexed:{ cell:IPlacement; key:number }[] = [];

        for (let r = 0; r < rows; r++)
        {
            for (let c = 0; c < cols; c++)
            {
                indexed.push({ cell: shape[r * cols + c], key: order(r, c) });
            }
        }

        indexed.sort((a, b) => a.key - b.key);

        const result:IPlacement[][] = [];

        for (let i = 0; i < indexed.length; i += groupSize)
        {
            result.push(indexed.slice(i, i + groupSize).map(x => x.cell));
        }

        return result;
    }
}