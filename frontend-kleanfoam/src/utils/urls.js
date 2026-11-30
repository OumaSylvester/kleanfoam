const baseURL = 'http://127.0.0.1/api/v1'
//endpoints
export default  getURLs = () => {
    let urls = {
        createService: `${baseURL}/services/`
    }
    return  urls
}