import { _decorator, v3, Vec3 } from 'cc';
import { IPlacement } from '../placements/IPlacement';
import { Location } from '../enums/Location';
const { ccclass } = _decorator;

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
}