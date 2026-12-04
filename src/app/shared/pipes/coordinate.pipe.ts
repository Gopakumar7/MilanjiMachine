import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'coordinate',
  standalone: true,
})
export class CoordinatePipe implements PipeTransform {
  transform(value: number | null | undefined, unit = 'mm', decimals = 2): string {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return `0.${'0'.repeat(decimals)} ${unit}`;
    }
    return `${value.toFixed(decimals)} ${unit}`;
  }
}
