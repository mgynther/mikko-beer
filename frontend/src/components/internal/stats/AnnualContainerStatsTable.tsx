import type React from 'react'

import type { OneAnnualContainerStats } from '../../types/stats/types'

import TableSkeleton from '../common/TableSkeleton'

import './StatsTable.css'
import { asText } from '../container/ContainerInfo'

const columnCount = 7

interface Props {
  annualContainers: OneAnnualContainerStats[]
  isLoading: boolean
}

function AnnualContainerStatsTable(props: Props): React.JSX.Element {
  return (
    <div>
      <table className='StatsTable'>
        <thead>
          <tr>
            <th>Year</th>
            <th>Container</th>
            <th>n</th>
            <th>Avg</th>
            <th>Med</th>
            <th>Mod</th>
            <th>σ</th>
          </tr>
        </thead>
        <tbody>
          <TableSkeleton
            isLoading={props.isLoading}
            rowCount={3}
            columnCount={columnCount}
          />
          {props.annualContainers.map((annualContainer) => (
            <tr key={`${annualContainer.year}-${annualContainer.containerId}`}>
              <td>{annualContainer.year}</td>
              <td>
                {asText({
                  id: annualContainer.containerId,
                  size: annualContainer.containerSize,
                  type: annualContainer.containerType,
                })}
              </td>
              <td>{annualContainer.reviewCount}</td>
              <td>{annualContainer.reviewAverage}</td>
              <td>{annualContainer.reviewMedian}</td>
              <td>{annualContainer.reviewMode}</td>
              <td>{annualContainer.reviewStandardDeviation}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default AnnualContainerStatsTable
