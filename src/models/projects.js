import db from './db.js';

const getAllProjects = async () => {
    const query = `
        SELECT
            p.project_id,
            p.organization_id,
            p.title,
            p.description,
            p.location,
            TO_CHAR(p.date, 'YYYY-MM-DD') AS date,
            o.name AS organization_name
        FROM public.project AS p
        INNER JOIN public.organization AS o
            ON p.organization_id = o.organization_id
        ORDER BY p.date;
    `;

    const result = await db.query(query);

    return result.rows;
};


const getProjectsByOrganizationId = async (organizationId) => {
    const query = `
        SELECT
            project_id,
            organization_id,
            title,
            description,
            location,
            date
        FROM public.project
        WHERE organization_id = $1
        ORDER BY date;
    `;

    const queryParams = [organizationId];
    const result = await db.query(query, queryParams);

    return result.rows;
};

const getUpcomingProjects = async (numberOfProjects) => {
    const query = `
        SELECT
            p.project_id,
            p.title,
            p.description,
            TO_CHAR(p.date, 'YYYY-MM-DD') AS date,
            p.location,
            p.organization_id,
            o.name AS organization_name
        FROM public.project AS p
        INNER JOIN public.organization AS o
            ON p.organization_id = o.organization_id
        WHERE p.date >= CURRENT_DATE
        ORDER BY p.date ASC
        LIMIT $1;
    `;

    const queryParams = [numberOfProjects];
    const result = await db.query(query, queryParams);

    return result.rows;
};

const getProjectDetails = async (id) => {
    const query = `
        SELECT
            p.project_id,
            p.title,
            p.description,
            TO_CHAR(p.date, 'YYYY-MM-DD') AS date,
            p.location,
            p.organization_id,
            o.name AS organization_name
        FROM public.project AS p
        INNER JOIN public.organization AS o
            ON p.organization_id = o.organization_id
        WHERE p.project_id = $1;
    `;

    const queryParams = [id];
    const result = await db.query(query, queryParams);

    return result.rows[0];
};

/**
 * Creates a new service project in the database.
 * @param {string} title - The title of the service project.
 * @param {string} description - The project description.
 * @param {string} location - The project location.
 * @param {string} date - The project date.
 * @param {number} organizationId - The ID of the associated organization.
 * @returns {number} The ID of the newly created project.
 */
const createProject = async (title, description, location, date, organizationId) => {
    const query = `
        INSERT INTO public.project (
            organization_id,
            title,
            description,
            location,
            date
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING project_id;
    `;

    const queryParams = [
        organizationId,
        title,
        description,
        location,
        date
    ];

    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Failed to create project');
    }

    return result.rows[0].project_id;
};

/**
 * Updates an existing service project in the database.
 * @param {number} projectId - The ID of the project to update.
 * @param {string} title - The updated project title.
 * @param {string} description - The updated project description.
 * @param {string} location - The updated project location.
 * @param {string} date - The updated project date.
 * @param {number} organizationId - The updated organization ID.
 * @returns {number} The ID of the updated project.
 */
const updateProject = async (
    projectId,
    title,
    description,
    location,
    date,
    organizationId
) => {
    const query = `
        UPDATE public.project
        SET
            title = $1,
            description = $2,
            location = $3,
            date = $4,
            organization_id = $5
        WHERE project_id = $6
        RETURNING project_id;
    `;

    const queryParams = [
        title,
        description,
        location,
        date,
        organizationId,
        projectId
    ];

    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Failed to update project');
    }

    return result.rows[0].project_id;
};

const addVolunteer = async (userId, projectId) => {
    const query = `
        INSERT INTO public.user_project (user_id, project_id)
        VALUES ($1, $2)
        ON CONFLICT (user_id, project_id) DO NOTHING;
    `;

    await db.query(query, [userId, projectId]);
};

const removeVolunteer = async (userId, projectId) => {
    const query = `
        DELETE FROM public.user_project
        WHERE user_id = $1
          AND project_id = $2;
    `;

    await db.query(query, [userId, projectId]);
};

const getVolunteerProjects = async (userId) => {
    const query = `
        SELECT
            p.project_id,
            p.title,
            p.description,
            TO_CHAR(p.date, 'YYYY-MM-DD') AS date,
            p.location,
            p.organization_id,
            o.name AS organization_name
        FROM public.user_project AS up
        INNER JOIN public.project AS p
            ON p.project_id = up.project_id
        INNER JOIN public.organization AS o
            ON o.organization_id = p.organization_id
        WHERE up.user_id = $1
        ORDER BY p.date ASC;
    `;

    const result = await db.query(query, [userId]);
    return result.rows;
};

export {
    getAllProjects,
    getProjectsByOrganizationId,
    getUpcomingProjects,
    getProjectDetails,
    createProject,
    updateProject,
    addVolunteer,
    removeVolunteer,
    getVolunteerProjects
};
                 