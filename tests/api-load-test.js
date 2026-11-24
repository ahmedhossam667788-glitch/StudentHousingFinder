import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    vus: 25,
    duration: '1m',

    thresholds: {
        http_req_failed: ['rate<0.01'],
        http_req_duration: ['p(95)<1000'],
    },
};

export default function () {
    const response = http.get(
        'http://localhost:5000/api/student/listings',
        {
            headers: {
                Authorization: `Bearer ${__ENV.STUDENT_TOKEN}`,
            },
        }
    );

    check(response, {
        'Status is 200': (r) => r.status === 200,
        'Response success': (r) => r.json('success') === true,
        'Listings is an array': (r) =>
            Array.isArray(r.json('listings')),
    });

    sleep(1);
}
