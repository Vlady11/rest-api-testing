import axios, { AxiosResponse } from 'axios';
import { config } from "../config";
import { TEST_CLEANUP_SECRET, TEST_AVATAR_COLOR, TEST_AVATAR_IMAGE } from '../fixtures';
import { faker } from '@faker-js/faker'

const signupUrl = `${config.BASE_URL}/signup`;
const cleanupUrl = (userId: string) => `${config.BASE_URL}/test/cleanup/user/${userId}`

const newUser = {

    "username": `vitest${faker.string.alphanumeric(8).toLowerCase()}`,
    "email": faker.internet.email().toLowerCase(),
    "password": process.env.TEST_PASSWORD,
    "avatarColor": TEST_AVATAR_COLOR,
    "avatarImage": TEST_AVATAR_IMAGE

}
console.log('New user for signup test:', newUser);

let signupResponse: AxiosResponse;
let authId: string;

beforeAll(async () => {
    signupResponse = await axios.post(signupUrl, newUser, {
        headers: {
            'x-test-secret': TEST_CLEANUP_SECRET,
        },
        validateStatus: () => true,
    })
    authId = signupResponse.data?.user?.authId ?? ''

    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log('beforeAll')
})

beforeEach(async () => { console.log('1') })
afterEach(async () => { console.log('2') })

afterAll(async () => {
    await axios.delete(cleanupUrl(authId), {
        headers: {
            'x-test-secret': TEST_CLEANUP_SECRET,
        },
        validateStatus: () => true,
    })
    console.log('afterAll');
})

describe('Signup flow', () => {
    // console.log('Signup response:', signupResponse)
    it('should sign up successfully', async () => {
        expect(signupResponse.status).toBe(201);
    })
    it('should contain correct message for signup', async () => {
        expect(signupResponse.data.message).toBe('User created successfully');
    })
    it('response has the correct top-level shape', async () => {
        expect(signupResponse.data).toMatchObject({
            message: expect.any(String),
            token: expect.any(String),
            user: expect.any(Object),
        });
    })
})

describe('User object', () => {
    it('user has _id and authId', async () => {  // async vs sync?
        expect(signupResponse.data.user).toMatchObject({
            _id: expect.any(String),
            authId: expect.any(String),      // any.(String) = any value??? what does it match?
        })
    });  // validate?? console.log()?? not needed, why?
    it('username is titled-cassed version of what was sent', async () => {
        const received = signupResponse.data.user.username.toLowerCase();
        expect(received).toBe(newUser.username.toLowerCase())
    })
    it('password is not the user object', async () => {
        const received = signupResponse.data.user.password;
        expect(received).toBeUndefined()
        expect(signupResponse.data.user).not.toHaveProperty('password')
    })
}); 

describe('Cookies', () => {
    it('set-cookies headers is defined', async () => {
        expect(signupResponse.headers).toHaveProperty('set-cookie')
    })
}) 

describe('Protection checks', () => {
    it('return 403 with wrong secrets', async () => {
        const res = await axios.delete(cleanupUrl(authId), {
            headers: {'x-test-secret': 'wrong-secret'},
            validateStatus: () => true,
        })
        expect(res.status).toBe(403)
    })
}) 
