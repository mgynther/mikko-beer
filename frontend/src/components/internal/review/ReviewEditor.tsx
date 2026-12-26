import type React from 'react'
import { useEffect, useState } from 'react'

import type { BeerWithIds, SelectBeerIf } from '../../types/beer/types'
import type { Container } from '../../types/container/types'
import type { Location, SearchLocationIf } from '../../types/location/types'
import type { ReviewContainerIf, ReviewRequest } from '../../types/review/types'

import SelectBeer from '../beer/SelectBeer'
import SelectContainer from '../container/SelectContainer'
import SearchLocation from '../location/SearchLocation'

import { confirmDialog } from '../confirm'
import { pad } from '../../util'

import ContainerInfo from '../container/ContainerInfo'
import Slider from '../common/Slider'

import '../../common/FlexRow.css'

import './ReviewEditor.css'

import Button from '../common/Button'

interface DraftBeer {
  id: string
  name: string
}

export interface ReviewDraft {
  additionalInfo: string
  beer: DraftBeer | undefined
  container: Container | undefined
  location: Location | undefined
  rating: number
  smell: string
  taste: string
  time: Date
}

interface Props {
  selectBeerIf: SelectBeerIf
  reviewContainerIf: ReviewContainerIf
  searchLocationIf: SearchLocationIf
  initialDraft: ReviewDraft
  isBeerFixed: boolean
  onChange: (review: ReviewRequest | undefined) => void
}

function toLocalDateTime(date: Date): string {
  const y = date.getFullYear()
  const mo = date.getMonth() + 1
  const d = date.getDate()
  const h = date.getHours()
  const mi = date.getMinutes()
  return `${pad(y)}-${pad(mo)}-${pad(d)}T${pad(h)}:${pad(mi)}`
}

function ReviewEditor(props: Props): React.JSX.Element {
  const { initialDraft } = props
  const [beer, setBeer] = useState<DraftBeer | undefined>(initialDraft.beer)
  const [container, setContainer] = useState<Container | undefined>(
    initialDraft.container,
  )
  const [rating, setRating] = useState<number>(initialDraft.rating)
  const [smell, setSmell] = useState(initialDraft.smell)
  const [taste, setTaste] = useState(initialDraft.taste)
  const [additionalInfo, setAdditionalInfo] = useState(
    initialDraft.additionalInfo,
  )
  const [location, setLocation] = useState<Location | undefined>(
    initialDraft.location,
  )
  const [time, setTime] = useState(toLocalDateTime(initialDraft.time))
  // Very crude validation may let garbage pass but assuming datetime-local
  // implementations set invalid or missing input to an empty string or
  // similar it should be fine.
  const isTimeValid = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/v.test(time)

  const isMissingData =
    beer === undefined ||
    container === undefined ||
    smell.length === 0 ||
    taste.length === 0 ||
    !isTimeValid

  useEffect(() => {
    if (isMissingData) {
      props.onChange(undefined)
      return
    }
    props.onChange({
      additionalInfo,
      beer: beer.id,
      container: container.id,
      location: location?.id ?? '',
      rating,
      smell,
      taste,
      time: new Date(time).toISOString(),
    })
  }, [
    isMissingData,
    additionalInfo,
    beer,
    container,
    location,
    rating,
    smell,
    taste,
    time,
  ])

  return (
    <div>
      <div>
        <h5>Beer</h5>
        <div className='ReviewContent'>
          {beer === undefined ? (
            <SelectBeer
              select={(beer: BeerWithIds) => {
                setBeer(beer)
              }}
              selectBeerIf={props.selectBeerIf}
            />
          ) : (
            <div className='FlexRow'>
              <div>{beer.name}</div>
              {!props.isBeerFixed && (
                <div>
                  <Button
                    onClick={() => {
                      setBeer(undefined)
                    }}
                    text='Change'
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div>
        <h5>Container</h5>
        <div className='ReviewContent'>
          {container === undefined ? (
            <SelectContainer
              reviewContainerIf={props.reviewContainerIf}
              select={(container: Container) => {
                setContainer(container)
              }}
            />
          ) : (
            <div className='FlexRow'>
              <ContainerInfo container={container} />
              {!props.isBeerFixed && (
                <div>
                  <Button
                    onClick={() => {
                      setContainer(undefined)
                    }}
                    text='Change'
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div>
        <h5>Other info</h5>
        <div className='ReviewContent'>
          <div>
            <input
              type='text'
              placeholder='Additional info'
              value={additionalInfo}
              onChange={(e) => {
                setAdditionalInfo(e.target.value)
              }}
            />
          </div>
          <div>
            {location === undefined ? (
              <SearchLocation
                confirm={confirmDialog}
                isCreateEnabled={true}
                placeholderText={'Location'}
                searchLocationIf={props.searchLocationIf}
                select={setLocation}
              />
            ) : (
              <div className='FlexRow'>
                <div>{location.name}</div>
                <Button
                  onClick={() => {
                    setLocation(undefined)
                  }}
                  text='Remove'
                />
              </div>
            )}
          </div>
          <div>
            <input
              type='datetime-local'
              id='time'
              aria-label='Time input'
              value={time}
              onChange={(e) => {
                setTime(e.target.value)
              }}
            />
          </div>
        </div>
      </div>
      <div>
        <h5>Smell</h5>
        <div className='ReviewContent'>
          <textarea
            className='ReviewArea'
            placeholder='Smell'
            value={smell}
            onChange={(e) => {
              setSmell(e.target.value)
            }}
          />
        </div>
      </div>
      <div>
        <h5>Taste</h5>
        <div className='ReviewContent'>
          <textarea
            className='ReviewArea'
            placeholder='Taste'
            value={taste}
            onChange={(e) => {
              setTaste(e.target.value)
            }}
          />
        </div>
      </div>
      <div>
        <h5>Rating</h5>
        <div className='ReviewContent'>
          <div className={`RatingNumber Rating-${rating}`}>{`${rating}`}</div>
          <Slider
            id='rating'
            className='RatingSlider'
            min={4}
            max={10}
            step={1}
            value={rating}
            setDisplayValue={(value: number) => {
              setRating(value)
            }}
            setValue={(value: number) => {
              setRating(value)
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default ReviewEditor
