import photos from '../../public/images/pocket-fishing/manifest.json'

export const fishPhoto = (id: number) => photos.find(photo => photo.id === id)
